import "./App.css";
import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Navbar from "./components/Navbar";
import Home from "./components/Home";

import Resources from "./components/resources/Resources";
import ResourceDetails from "./components/resources/ResourceDetails";

import AdminLogin from "./components/admin/AdminLogin";
import AdminDashboard from "./components/admin/AdminDashboard";
import AddResource from "./components/admin/AddResource";
import EditResource from "./components/admin/EditResource";

function ProtectedAdminRoute({ children }) {
    return sessionStorage.getItem("adminToken")
        ? children
        : <Navigate to="/admin/login" replace />;
}

function App() {
    return (
        <BrowserRouter>

            <Navbar />

            <Routes>

                {/* Home Page */}
                <Route path="/" element={<Home />} />

                {/* Resource Pages */}
                <Route path="/resources" element={<Resources />} />
                <Route path="/resources/:id" element={<ResourceDetails />} />

                {/* Admin Pages */}
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin/dashboard" element={<ProtectedAdminRoute><AdminDashboard /></ProtectedAdminRoute>} />
                <Route path="/admin/add-resource" element={<ProtectedAdminRoute><AddResource /></ProtectedAdminRoute>} />
                <Route path="/admin/edit-resource/:id" element={<ProtectedAdminRoute><EditResource /></ProtectedAdminRoute>} />

            </Routes>

        </BrowserRouter>
    );
}

export default App;
