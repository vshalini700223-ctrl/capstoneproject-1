//1. initialise the express
require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { body, param, query, validationResult } = require("express-validator");

const app = express();
const PORT = process.env.PORT || 5001;

if (!process.env.MONGODB_URI) {
    console.error("MONGODB_URI is required.");
    process.exit(1);
}

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET.includes("replace")) {
    console.error("JWT_SECRET must be configured with at least 32 characters.");
    process.exit(1);
}

app.use(helmet());
app.use(express.json({ limit: "100kb" }));

//3.connection establishment
mongoose.connect(process.env.MONGODB_URI)
.then(() => {
    console.log("MongoDB connected successfully!");

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
})
.catch(err => {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
});

const corsOption = {
    origin: [
        'http://localhost:3000',
        'https://neon-otter-a6853f.netlify.app'
    ],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE"]
};

app.use(cors(corsOption));

app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    next();
});

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false
});

const authenticateAdmin = (req, res, next) => {
    const authorization = req.get("authorization");
    if (!authorization || !authorization.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Authentication required" });
    }

    try {
        const token = authorization.slice(7);
        req.admin = jwt.verify(token, process.env.JWT_SECRET);
        if (req.admin.role !== "Admin") {
            return res.status(403).json({ error: "Admin access required" });
        }
        next();
    } catch (error) {
        return res.status(401).json({ error: "Invalid or expired authentication" });
    }
};

const handleValidation = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ error: "Invalid request data" });
    }
    next();
};


const resourceValidation = [
    body("title").isString().trim().isLength({ min: 2, max: 120 }),
    body("category").isString().trim().isIn([
        "Women's Rights",
        "Government Schemes",
        "Helplines",
        "Support Organizations"
    ]),
    body("description").isString().trim().isLength({ min: 20, max: 3000 }),
    body("contactNumber")
        .optional({ checkFalsy: true })
        .isString()
        .trim()
        .isLength({ min: 3, max: 20 })
        .matches(/^[0-9+\s()-]+$/),
    body("websiteLink")
        .optional({ checkFalsy: true })
        .isString()
        .trim()
        .isURL({ protocols: ["http", "https"], require_protocol: true })
        .isLength({ max: 500 })
];


const objectIdValidation = [
    param("id").isMongoId()
];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// 4. Create Admin Schema

const adminSchema = new mongoose.Schema({
    name: { type: String, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: {
        type: String,
        default: "Admin"
    }
});

adminSchema.pre("save", async function () {
    if (!this.isModified("password") || /^\$2[aby]\$/.test(this.password)) {
        return;
    }
    this.password = await bcrypt.hash(this.password, 12);
});

const Admin = mongoose.model("Admin", adminSchema, "admin");
// 5. Create Resource Schema

const resourceSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    category: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true,
        minlength: 20
    },
    contactNumber: {
        type: String
    },
    websiteLink: {
        type: String
    },
    dateAdded: {
        type: Date,
        default: Date.now
    }
});

const Resource = mongoose.model("Resource", resourceSchema, "resources");
// 10. Health Check
app.get("/", (req, res) => {
    res.send("Women support portal runs successfully.");
});
// 16. Admin Login
app.post("/admin/login", loginLimiter,
    body("email").isEmail().normalizeEmail(),
    body("password").isString().isLength({ min: 8, max: 128 }),
    handleValidation,
    async (req, res) => {
    try {
        const { email, password } = req.body;

        const admin = await Admin.findOne({ email: email.trim().toLowerCase() }).select("+password");
        let passwordMatches = false;
        let legacyPassword = false;

        if (admin && admin.role === "Admin") {
            if (/^\$2[aby]\$/.test(admin.password)) {
                passwordMatches = await bcrypt.compare(password, admin.password);
            } else {
                legacyPassword = admin.password === password;
                passwordMatches = legacyPassword;
            }
        }

        if (!passwordMatches) {
            return res.status(401).json({ error: "Invalid credentials" });
        }

        if (legacyPassword) {
            admin.password = await bcrypt.hash(password, 12);
            await admin.save();
        }

        const token = jwt.sign(
            { sub: admin._id.toString(), role: admin.role || "Admin" },
            process.env.JWT_SECRET,
            { expiresIn: "1h", issuer: "women-support-portal" }
        );

        res.json({
            message: "Admin login successful",
            token
        });

    } catch (error) {
        console.error("Admin login failed:", error);
        res.status(500).json({ error: "Unable to process login" });
    }
});


// 11. Add Resource
// Fetch All Resources with Search and Category Filter
app.get("/resources", async (req, res) => {
    try {
        const { search, category } = req.query;

        let filter = {};

        if (search) {
            if (typeof search !== "string" || search.length > 100) {
                return res.status(400).json({ error: "Invalid search value" });
            }
            filter.title = { $regex: escapeRegex(search), $options: "i" };
        }

        if (category) {
            if (typeof category !== "string" || category.length > 100) {
                return res.status(400).json({ error: "Invalid category value" });
            }
            filter.category = category;
        }

        const output = await Resource.find(filter);

        res.send(output);
    } catch (error) {
        console.error("Resource search failed:", error);
        res.status(500).json({ error: "Unable to retrieve resources" });
    }
});
// 11. Add Resource
app.post("/resources", authenticateAdmin, resourceValidation, handleValidation, async (req, res) => {
    try {
        const resource = new Resource(req.body);

        const result = await resource.save();

        res.status(201).json({
            message: "Resource added successfully",
            resource: result
        });

    } catch (error) {
        console.error("Resource creation failed:", error);
        res.status(500).json({ error: "Unable to add resource" });
    }
});
// 13. Fetch Resource by ID
app.get("/resources/:id", objectIdValidation, handleValidation, async (req, res) => {
    try {
        const idd = req.params.id;

        const resource = await Resource.findById(idd);

        if (!resource) {
            return res.status(404).json({ error: "Resource not found" });
        }

        res.send(resource);

    } catch (error) {
        console.error("Resource lookup failed:", error);
        res.status(500).json({ error: "Unable to retrieve resource" });
    }
});
// 14. Delete Resource
app.delete("/resources/:id", authenticateAdmin, objectIdValidation, handleValidation, async (req, res) => {
    try {
        const idd = req.params.id;

        const result = await Resource.findByIdAndDelete(idd);

        if (!result) {
            return res.status(404).json({ error: "Resource not found" });
        }

        res.json({ message: "Resource deleted successfully" });

    } catch (error) {
        console.error("Resource deletion failed:", error);
        res.status(500).json({ error: "Unable to delete resource" });
    }
});
//update resourse
// 15. Update Resource
app.put("/resources/:id", authenticateAdmin, objectIdValidation, resourceValidation, handleValidation, async (req, res) => {
    try {
        const idd = req.params.id;

        const result = await Resource.findByIdAndUpdate(
            idd,
            req.body,
            { new: true, runValidators: true }
        );

        if (!result) {
            return res.status(404).json({ error: "Resource not found" });
        }

        res.json({
            message: "Resource updated successfully",
            resource: result
        });

    } catch (error) {
        console.error("Resource update failed:", error);
        res.status(500).json({ error: "Unable to update resource" });
    }
});
// Get Resources by Category
app.get("/resources/category/:category", async (req, res) => {
    try {
        const category = req.params.category;

        const output = await Resource.find({
            category: category
        });

        if (output.length === 0) {
            return res.status(404).json({
                message: "No resources found in this category"
            });
        }

        res.json(output);
    } catch (error) {
        console.error("Category lookup failed:", error);
        res.status(500).json({ error: "Unable to retrieve resources" });
    }
});
// 9. Get Total Resource Count
app.get("/resources/count", async (req, res) => {
    try {
        const count = await Resource.countDocuments();

        res.status(200).json({
            totalResources: count
        });

    } catch (error) {
        console.error("Resource count failed:", error);
        res.status(500).json({ error: "Unable to retrieve resource count" });
    }
});
