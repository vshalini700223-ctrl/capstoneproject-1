
import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

function decodeText(value) {
    return (value || "")
        .replace(/&#x27;/gi, "'")
        .replace(/&#x2F;/gi, "/")
        .replace(/&amp;/gi, "&")
        .replace(/&quot;/gi, '"')
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">");
}

function EditResource() {

    const { id } = useParams();
    const navigate = useNavigate();

    const [title, setTitle] = useState("");
    const [category, setCategory] = useState("");
    const [description, setDescription] = useState("");
    const [contactNumber, setContactNumber] = useState("");
    const [websiteLink, setWebsiteLink] = useState("");

    useEffect(() => {
        fetch(`http://localhost:5001/resources/${id}`)
            .then(response => response.json())
            .then(data => {
                setTitle(decodeText(data.title));
                setCategory(decodeText(data.category));
                setDescription(decodeText(data.description));
                setContactNumber(decodeText(data.contactNumber));
                setWebsiteLink(decodeText(data.websiteLink));
            })
            .catch(error => console.log(error));
    }, [id]);

    const updateResource = async (e) => {
        e.preventDefault();

        const resource = {
            title,
            category,
            description,
            contactNumber,
            websiteLink
        };

        try {
            const response = await fetch(`http://localhost:5001/resources/${id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${sessionStorage.getItem("adminToken")}`
                },
                body: JSON.stringify(resource)
            });

            const data = await response.json();

            if (response.ok) {
                alert("Resource updated successfully");
                navigate("/admin/dashboard");
            } else {
                alert(data.error || "Update failed");
            }

        } catch (error) {
            console.log(error);
            alert("Something went wrong");
        }
    };

    return (
        <div>
            <h1>Edit Resource</h1>

            <form onSubmit={updateResource}>

                <input
                    type="text"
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
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    minLength="20"
                    required
                />
                <br /><br />

                <input
                    type="text"
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                />
                <br /><br />

                <input
                    type="url"
                    value={websiteLink}
                    onChange={(e) => setWebsiteLink(e.target.value)}
                />
                <br /><br />

                <button type="submit">Save Changes</button>

                <button
                    type="button"
                    onClick={() => navigate("/admin/dashboard")}
                >
                    Cancel
                </button>

            </form>
        </div>
    );
}

export default EditResource;
