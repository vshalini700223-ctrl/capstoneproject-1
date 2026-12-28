
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

function AddResource() {

    const [title, setTitle] = useState("");
    const [category, setCategory] = useState("");
    const [description, setDescription] = useState("");
    const [contactNumber, setContactNumber] = useState("");
    const [websiteLink, setWebsiteLink] = useState("");

    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();

        const resource = {
            title,
            category,
            description,
            contactNumber,
            websiteLink
        };

        try {
            const response = await fetch("https://capstoneproject-1-hc0f.onrender.com/resources", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${sessionStorage.getItem("adminToken")}`
                },
                body: JSON.stringify(resource)
            });

            const data = await response.text();

            if (response.ok) {
                alert(data);
                setTitle("");
                setCategory("");
                setDescription("");
                setContactNumber("");
                setWebsiteLink("");
                navigate("/admin/dashboard");
            } else {
                alert("Error: " + data);
            }

        } catch (error) {
            console.log(error);
            alert("Something went wrong: " + error.message);
        }
    };

    return (
        <div>
            <h1>Add New Resource</h1>

            <form onSubmit={handleSubmit}>

                <input
                    type="text"
                    placeholder="Resource Title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                />

                <br /><br />

                <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    required
                >
                    <option value="">Select Category</option>
                    <option value="Women's Rights">Women's Rights</option>
                    <option value="Government Schemes">Government Schemes</option>
                    <option value="Helplines">Helplines</option>
                    <option value="Support Organizations">Support Organizations</option>
                </select>

                <br /><br />

                <textarea
                    placeholder="Description (minimum 20 characters)"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    minLength="20"
                    required
                />

                <br /><br />

                <input
                    type="text"
                    placeholder="Contact Number"
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                />

                <br /><br />

                <input
                    type="url"
                    placeholder="Website Link"
                    value={websiteLink}
                    onChange={(e) => setWebsiteLink(e.target.value)}
                />

                <br /><br />

                <button type="submit">Add Resource</button>

            </form>
        </div>
    );
}

export default AddResource;
