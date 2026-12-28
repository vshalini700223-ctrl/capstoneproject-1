
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

function Resources() {

    const [resources, setResources] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {

        const fetchResources = async () => {
            try {
                const response = await fetch("https://capstoneproject-1-hc0f.onrender.com/resources");

                const data = await response.json();

                console.log("Backend Response:", data);

                if (!response.ok) {
                    throw new Error(data.message || data.error || "Failed to fetch resources");
                }

                if (Array.isArray(data)) {
                    setResources(data);
                } else if (Array.isArray(data.resources)) {
                    setResources(data.resources);
                } else {
                    setResources([]);
                }

            } catch (error) {
                console.log("Error:", error);
                setError(error.message);
            } finally {
                setLoading(false);
            }
        };

        fetchResources();

    }, []);

    if (loading) {
        return <h2>Loading resources...</h2>;
    }

    if (error) {
        return <h2>Error: {error}</h2>;
    }

    return (
        <div>
            <h1>Available Resources</h1>

            {resources.length === 0 ? (
                <p>No resources available.</p>
            ) : (
                resources.map(resource => (
                    <div key={resource._id}>
                        <h3>{resource.title}</h3>

                        <p>Category: {resource.category}</p>

                        <p>{resource.description}</p>

                        <Link to={`/resources/${resource._id}`}>
                            View Details
                        </Link>

                        <hr />
                    </div>
                ))
            )}

        </div>
    );
}

export default Resources;
