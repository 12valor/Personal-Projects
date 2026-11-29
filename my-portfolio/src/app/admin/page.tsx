"use client";
import React, { useState, useEffect } from "react";
import Image from "next/image";
import { MessageSquare, Trash2, Mail, Lock, LogOut, Layers, Cpu, Monitor } from "lucide-react";
import { verifyAdminPassword, checkAuth, logout } from "../actions"; 
import HardwareManager from "./HardwareManager";
import FeaturedProjectsManager from "./FeaturedProjectsManager";

// --- CONFIGURATION (No API Key needed) ---
const CLOUDINARY_CLOUD_NAME = "ddjrj0ymx";
const CLOUDINARY_PRESET = "Portfolio";

// --- TYPES ---
interface Project {
  id: number;
  title: string;
  category: string;
  role: string;
  year: string;
  description: string;
  image_url: string;
  gallery_urls: string[] | null;
  preview_video_url?: string | null;
  is_featured: boolean;
  project_url?: string;
  display_index: number;
  slug?: string;
  is_published?: boolean;
  case_study?: any;
}

interface Inquiry {
  id: number;
  created_at: string;
  name: string;
  email: string;
  message: string;
}

interface TechStackItem {
  id: number;
  name: string;
  kind: string;
  logo_url: string;
}

interface ClientItem {
  id: number;
  name: string;
  logo_url: string;
  website_url: string | null;
  display_index: number;
  is_visible: boolean;
}

const TECH_STACK_KINDS = ["Web Development", "Editing", "Tools", "Background Tools"];

export default function AdminPanel() {
  // --- AUTH STATE ---
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [passwordInput, setPasswordInput] = useState("");
  const [loginError, setLoginError] = useState("");

  // --- DATA STATE ---
  const [activeTab, setActiveTab] = useState("add"); 
  const [loading, setLoading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(""); 
  const [projects, setProjects] = useState<Project[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [techStack, setTechStack] = useState<TechStackItem[]>([]);
  const [techStackError, setTechStackError] = useState("");
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [clientsError, setClientsError] = useState("");
  const [projectFilter, setProjectFilter] = useState<"all" | "website" | "systems" | "graphic" | "video">("all");
  
  // --- FORM STATE ---
  const [editId, setEditId] = useState<number | null>(null);
  const [techEditId, setTechEditId] = useState<number | null>(null);
  const [clientEditId, setClientEditId] = useState<number | null>(null);
  
  // FIX: Changed default category to "Website" so it matches the dropdown's first option
  const [formData, setFormData] = useState({
    title: "", category: "Website", role: "", year: "", description: "", is_featured: false, project_url: "", display_index: 0, preview_video_url: "",
  });
  
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [selectedVideoFile, setSelectedVideoFile] = useState<File | null>(null);
  const [techFormData, setTechFormData] = useState({ name: "", kind: "Web Development", logo_url: "" });
  const [selectedTechLogo, setSelectedTechLogo] = useState<File | null>(null);
  const [clientFormData, setClientFormData] = useState({
    name: "",
    logo_url: "",
    website_url: "",
    display_index: 0,
    is_visible: true,
  });
  const [selectedClientLogo, setSelectedClientLogo] = useState<File | null>(null);
  const [existingMainImage, setExistingMainImage] = useState<string | null>(null);
  const [existingGalleryImages, setExistingGalleryImages] = useState<string[]>([]);

  // --- 1. CHECK AUTH ON LOAD ---
  useEffect(() => {
    checkAuth().then((isLoggedIn) => {
      if (isLoggedIn) setIsAuthenticated(true);
      setAuthLoading(false);
    });
  }, []);

  // --- 2. FETCH DATA ---
  useEffect(() => {
    if (isAuthenticated) {
      if (activeTab === "list" || activeTab === "graphic-designs" || activeTab === "hardware" || activeTab === "featured") fetchProjects();
      else if (activeTab === "inquiries") fetchInquiries();
      else if (activeTab === "tech-stack") fetchTechStack();
      else if (activeTab === "clients") fetchClients();
    }
  }, [activeTab, isAuthenticated]);

  // --- HANDLERS ---
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const isValid = await verifyAdminPassword(passwordInput);
    if (isValid) { setIsAuthenticated(true); setLoginError(""); } 
    else { setLoginError("Incorrect password"); }
  };

  const handleLogout = async () => {
    await logout();
    setIsAuthenticated(false);
  };

  const fetchProjects = async () => {
    const response = await fetch("/api/projects?drafts=true");
    if (!response.ok) throw new Error("Failed to fetch projects");
    const data = await response.json();
    setProjects(data);
  };

  const fetchInquiries = async () => {
    const response = await fetch("/api/inquiries");
    if (!response.ok) throw new Error("Failed to fetch inquiries");
    const data = await response.json();
    setInquiries(data);
  };

  const fetchTechStack = async () => {
    try {
      const response = await fetch("/api/tech-stack");
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.error || "Failed to fetch tech stack");
      }

      setTechStack(data);
      setTechStackError("");
    } catch (error) {
      console.error(error);
      setTechStack([]);
      setTechStackError(error instanceof Error ? error.message : "Failed to fetch tech stack");
    }
  };

  const fetchClients = async () => {
    try {
      const response = await fetch("/api/clients");
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.error || "Failed to fetch clients");
      }

      setClients(data);
      setClientsError("");
    } catch (error) {
      console.error(error);
      setClients([]);
      setClientsError(error instanceof Error ? error.message : "Failed to fetch clients");
    }
  };

  const handleEdit = (project: Project) => {
    setEditId(project.id);
    setFormData({
      title: project.title,
      category: project.category,
      role: project.role || "",
      year: project.year || "",
      description: project.description || "",
      is_featured: project.is_featured || false,
      project_url: project.project_url || "",
      display_index: project.display_index ?? 0,
      preview_video_url: project.preview_video_url || "",
    });
    setExistingMainImage(project.image_url || null);
    setExistingGalleryImages(project.gallery_urls || []);
    setSelectedFiles([]); 
    setSelectedVideoFile(null);
    setActiveTab("add");
    window.scrollTo(0, 0);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this project?")) return;
    try {
      const response = await fetch(`/api/projects/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to delete project");
      fetchProjects();
      alert("Project deleted.");
    } catch (err) { console.error(err); alert("Error deleting project."); }
  };

  const handleDeleteInquiry = async (id: number) => {
    if (!confirm("Delete this message?")) return;
    try {
      const response = await fetch(`/api/inquiries/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to delete inquiry");
      fetchInquiries(); 
    } catch (err) { console.error(err); alert("Error deleting inquiry."); }
  };

  const handleEditTech = (item: TechStackItem) => {
    setTechEditId(item.id);
    setTechFormData({ name: item.name, kind: item.kind || "Tools", logo_url: item.logo_url });
    setSelectedTechLogo(null);
    window.scrollTo(0, 0);
  };

  const handleDeleteTech = async (id: number) => {
    if (!confirm("Delete this tech stack item?")) return;
    try {
      const response = await fetch(`/api/tech-stack/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to delete tech stack item");
      fetchTechStack();
    } catch (err) { console.error(err); alert("Error deleting tech stack item."); }
  };

  const handleEditClient = (item: ClientItem) => {
    setClientEditId(item.id);
    setClientFormData({
      name: item.name,
      logo_url: item.logo_url,
      website_url: item.website_url || "",
      display_index: item.display_index,
      is_visible: item.is_visible,
    });
    setSelectedClientLogo(null);
    window.scrollTo(0, 0);
  };

  const handleDeleteClient = async (id: number) => {
    if (!confirm("Delete this client logo?")) return;
    try {
      const response = await fetch(`/api/clients/${id}`, {
        method: "DELETE",
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(result?.error || "Failed to delete client");
      }
      await fetchClients();
    } catch (error) {
      console.error(error);
      alert(error instanceof Error ? error.message : "Error deleting client.");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFiles(Array.from(e.target.files));
    }
  };

  const handleTechLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedTechLogo(e.target.files?.[0] ?? null);
  };

  const handleClientLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedClientLogo(e.target.files?.[0] ?? null);
  };

  // --- NEW CLIENT-SIDE UPLOAD HELPER (No API Key needed) ---
  const uploadFilesClientSide = async (files: File[]) => {
    const uploadPromises = files.map(async (file, index) => {
        const data = new FormData();
        data.append("file", file);
        data.append("upload_preset", CLOUDINARY_PRESET); // "Portfolio"

        // Update status for user feedback
        setUploadStatus(`Uploading image ${index + 1} of ${files.length}...`);

        const res = await fetch(
            `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
            { method: "POST", body: data }
        );

        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error?.message || "Upload failed");
        }

        const result = await res.json();
        return result.secure_url;
    });

    // Run all uploads simultaneously
    return Promise.all(uploadPromises);
  };

  const uploadVideoClientSide = async (file: File) => {
    const data = new FormData();
    data.append("file", file);
    data.append("upload_preset", CLOUDINARY_PRESET);

    setUploadStatus("Uploading preview video...");

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/video/upload`,
      { method: "POST", body: data }
    );

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || "Video upload failed");
    }

    const result = await res.json();
    return result.secure_url as string;
  };

  const resetTechForm = () => {
    setTechEditId(null);
    setTechFormData({ name: "", kind: "Web Development", logo_url: "" });
    setSelectedTechLogo(null);
  };

  const handleTechSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setUploadStatus("");

    try {
      let logoUrl = techFormData.logo_url;

      if (selectedTechLogo) {
        setUploadStatus("Uploading logo...");
        const [uploadedLogo] = await uploadFilesClientSide([selectedTechLogo]);
        logoUrl = uploadedLogo;
        setUploadStatus("Upload complete!");
      }

      const payload = {
        name: techFormData.name,
        kind: techFormData.kind,
        logo_url: logoUrl,
      };

      const response = await fetch(techEditId ? `/api/tech-stack/${techEditId}` : "/api/tech-stack", {
        method: techEditId ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(result?.error || "Failed to save tech stack item");
      }

      resetTechForm();
      await fetchTechStack();
      alert(techEditId ? "Tech stack item updated." : "Tech stack item added.");
    } catch (error) {
      console.error(error);
      alert(`Error: ${error}`);
    } finally {
      setLoading(false);
      setUploadStatus("");
    }
  };

  const resetClientForm = () => {
    setClientEditId(null);
    setClientFormData({
      name: "",
      logo_url: "",
      website_url: "",
      display_index: 0,
      is_visible: true,
    });
    setSelectedClientLogo(null);
  };

  const handleClientSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setUploadStatus("");

    try {
      let logoUrl = clientFormData.logo_url;

      if (selectedClientLogo) {
        setUploadStatus("Uploading client logo...");
        const [uploadedLogo] = await uploadFilesClientSide([selectedClientLogo]);
        logoUrl = uploadedLogo;
        setUploadStatus("Upload complete!");
      }

      const response = await fetch(
        clientEditId ? `/api/clients/${clientEditId}` : "/api/clients",
        {
          method: clientEditId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...clientFormData,
            logo_url: logoUrl,
          }),
        },
      );
      const result = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(result?.error || "Failed to save client");
      }

      const wasEditing = clientEditId !== null;
      resetClientForm();
      await fetchClients();
      alert(wasEditing ? "Client updated." : "Client added.");
    } catch (error) {
      console.error(error);
      alert(error instanceof Error ? error.message : "Failed to save client");
    } finally {
      setLoading(false);
      setUploadStatus("");
    }
  };

  // --- SUBMIT LOGIC ---
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setUploadStatus("");

    try {
      let finalMainImage = existingMainImage;
      let finalGallery = [...existingGalleryImages];
      let finalPreviewVideo = formData.preview_video_url.trim();

      // 1. UPLOAD PREVIEW VIDEO (if selected)
      if (selectedVideoFile) {
        setUploadStatus("Uploading preview video...");
        const uploadedVideoUrl = await uploadVideoClientSide(selectedVideoFile);
        finalPreviewVideo = uploadedVideoUrl;
        setUploadStatus("Video upload complete!");
      }

      // 2. UPLOAD FILES (Client-Side)
      if (selectedFiles.length > 0) {
          setUploadStatus("Starting image uploads...");
          
          const newUrls = await uploadFilesClientSide(selectedFiles);
          
          if (newUrls.length > 0) {
             if (!finalMainImage) {
                 finalMainImage = newUrls[0]; 
                 finalGallery = [...finalGallery, ...newUrls.slice(1)];
             } else {
                 finalGallery = [...finalGallery, ...newUrls];
             }
          }
          setUploadStatus("Image upload complete!");
      }

      // 3. SAVE PROJECT
      const payload = {
          title: formData.title,
          category: formData.category,
          role: formData.role,
          year: formData.year,
          description: formData.description,
          image_url: finalMainImage || "",     
          gallery_urls: finalGallery,   
          preview_video_url: finalPreviewVideo || null,
          is_featured: formData.is_featured,
          project_url: formData.project_url,
          display_index: formData.display_index,
      };

      if (editId) {
          const response = await fetch(`/api/projects/${editId}`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          });
          if (!response.ok) throw new Error("Failed to update project");
          alert("Project updated successfully!");
      } else {
          const response = await fetch("/api/projects", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          });
          if (!response.ok) throw new Error("Failed to create project");
          alert("Project created successfully!");
      }

      resetForm();
      if (editId) setActiveTab("list");

    } catch (error) {
      console.error(error);
      alert(`Error: ${error}`);
    } finally {
      setLoading(false);
      setUploadStatus("");
    }
  };

  const resetForm = () => {
    setEditId(null);
    setFormData({
      title: "",
      category: "Website",
      role: "",
      year: "",
      description: "",
      is_featured: false,
      project_url: "",
      display_index: 0,
      preview_video_url: "",
    });
    setSelectedFiles([]);
    setSelectedVideoFile(null);
    setExistingMainImage(null);
    setExistingGalleryImages([]);
  };

  const getCategoryColor = (cat: string) => {
    const lower = (cat || "").toLowerCase();
    if (lower.includes("web") || cat === "Website" || cat === "Components") return "bg-blue-50 text-blue-700 border-blue-200";
    if (lower.includes("system")) return "bg-emerald-50 text-emerald-700 border-emerald-200";
    if (lower.includes("video") || lower.includes("reel")) return "bg-purple-50 text-purple-700 border-purple-200";
    if (lower.includes("graphic") || lower.includes("gfx") || lower.includes("poster") || lower.includes("pubmat") || lower.includes("brand")) return "bg-amber-50 text-amber-800 border-amber-200";
    return "bg-gray-100 text-gray-700 border-gray-200";
  };

  // --- RENDER 1: LOADING ---
  if (authLoading) return <div className="min-h-screen bg-gray-50 flex items-center justify-center text-gray-400">Loading...</div>;

  // --- RENDER 2: LOGIN ---
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4 font-sans text-gray-950 [&_input::placeholder]:text-gray-600">
        <div className="bg-white p-8 rounded-2xl shadow-xl max-w-sm w-full border border-gray-200">
          <div className="flex justify-center mb-6"><div className="w-12 h-12 bg-black rounded-full flex items-center justify-center text-white"><Lock className="w-6 h-6" /></div></div>
          <h2 className="text-xl font-bold text-center text-gray-900 mb-2">Admin Access</h2>
          <form onSubmit={handleLogin} className="space-y-4">
            <input type="password" value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} className="w-full border border-gray-300 rounded-lg px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-black" placeholder="Password" />
            {loginError && <p className="text-red-500 text-xs font-medium text-center">{loginError}</p>}
            <button type="submit" className="w-full bg-black text-white py-3 rounded-lg text-sm font-bold hover:bg-gray-800 transition-colors">Unlock Panel</button>
          </form>
        </div>
      </div>
    );
  }

  // --- RENDER 3: ADMIN PANEL ---
  return (
    <div className="min-h-screen bg-gray-50 text-gray-950 font-sans [&_input::placeholder]:text-gray-600 [&_textarea::placeholder]:text-gray-600">
      <header className="bg-white border-b border-gray-200 px-8 py-4 flex justify-between sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-3"><div className="w-3 h-3 bg-black rounded-full"></div><h1 className="font-semibold text-lg text-black">Portfolio Admin</h1></div>
        <div className="flex items-center gap-6">
            <a href="/" target="_blank" className="text-sm text-gray-600 hover:text-black transition-colors font-medium">View Live Site ↗</a>
            <button onClick={handleLogout} className="text-red-500 hover:text-red-700 transition-colors" title="Logout"><LogOut className="w-5 h-5" /></button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto py-12 px-6">
        
        {/* Navigation Tabs */}
        <div className="flex border-b border-gray-200 mb-8 overflow-x-auto">
          <button onClick={() => { setActiveTab("add"); resetForm(); }} className={`pb-3 px-4 text-sm font-bold transition-colors border-b-2 whitespace-nowrap ${activeTab === "add" ? "border-black text-black" : "border-transparent text-gray-500 hover:text-black"}`}>{editId ? "Editing..." : "Add New"}</button>
          <button onClick={() => setActiveTab("list")} className={`pb-3 px-4 text-sm font-bold transition-colors border-b-2 whitespace-nowrap ${activeTab === "list" ? "border-black text-black" : "border-transparent text-gray-500 hover:text-black"}`}>Edit Projects</button>
          <button onClick={() => { setActiveTab("featured"); resetForm(); }} className={`pb-3 px-4 text-sm font-bold transition-colors border-b-2 whitespace-nowrap flex items-center gap-1.5 ${activeTab === "featured" ? "border-black text-black" : "border-transparent text-gray-500 hover:text-black"}`}><Monitor className="w-4 h-4" /> Featured Projects</button>
          <button onClick={() => { setActiveTab("hardware"); resetForm(); }} className={`pb-3 px-4 text-sm font-bold transition-colors border-b-2 whitespace-nowrap flex items-center gap-1.5 ${activeTab === "hardware" ? "border-black text-black" : "border-transparent text-gray-500 hover:text-black"}`}><Cpu className="w-4 h-4" /> Hardware Projects</button>
          <button onClick={() => { setActiveTab("graphic-designs"); resetForm(); setFormData((prev) => ({ ...prev, category: "Graphic Design" })); }} className={`pb-3 px-4 text-sm font-bold transition-colors border-b-2 whitespace-nowrap ${activeTab === "graphic-designs" ? "border-black text-black" : "border-transparent text-gray-500 hover:text-black"}`}>Graphic Designs</button>
          <button onClick={() => { setActiveTab("tech-stack"); resetTechForm(); }} className={`pb-3 px-4 text-sm font-bold transition-colors border-b-2 whitespace-nowrap ${activeTab === "tech-stack" ? "border-black text-black" : "border-transparent text-gray-500 hover:text-black"}`}>Tech Stack</button>
          <button onClick={() => { setActiveTab("clients"); resetClientForm(); }} className={`pb-3 px-4 text-sm font-bold transition-colors border-b-2 whitespace-nowrap ${activeTab === "clients" ? "border-black text-black" : "border-transparent text-gray-500 hover:text-black"}`}>Clients</button>
          <button onClick={() => setActiveTab("inquiries")} className={`pb-3 px-4 text-sm font-bold transition-colors border-b-2 whitespace-nowrap flex items-center gap-2 ${activeTab === "inquiries" ? "border-black text-black" : "border-transparent text-gray-500 hover:text-black"}`}><MessageSquare className="w-4 h-4" /> Inquiries</button>
        </div>

        {/* --- ADD / EDIT FORM --- */}
        {activeTab === "add" && (
          <div className="bg-white border border-gray-200 rounded-lg p-8 shadow-sm animate-in fade-in duration-500">
            <form onSubmit={handleSubmit} className="space-y-6">
              
              <div className="flex flex-col md:flex-row gap-6">
                  <div className="flex-1 space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-gray-700">Category</label>
                    <select value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})} className="w-full border border-gray-300 rounded px-4 py-3 text-sm bg-white focus:outline-none focus:border-black">
                      <optgroup label="Web Design"><option value="Website">Website</option><option value="Components">Components</option></optgroup>
                      <optgroup label="Systems"><option value="Systems">Systems</option></optgroup>
                      <optgroup label="Hardware">
                        <option value="Embedded Systems">Embedded Systems</option>
                        <option value="IoT">IoT</option>
                        <option value="Arduino">Arduino</option>
                        <option value="Electronics">Electronics</option>
                        <option value="Robotics">Robotics</option>
                        <option value="Hardware">Hardware</option>
                      </optgroup>
                      <optgroup label="Graphic Design">
                        <option value="Graphic Design">Graphic Design (General)</option>
                        <option value="Posters/Pubmats">Posters/Pubmats</option>
                        <option value="GFX">GFX</option>
                        <option value="Branding">Branding</option>
                      </optgroup>
                      <optgroup label="Video Editing"><option value="Reels">Reels</option><option value="Long Form">Long Form</option></optgroup>
                    </select>
                  </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-2"><label className="text-xs font-bold uppercase tracking-wider text-gray-700">Title</label><input type="text" required value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} className="w-full border border-gray-300 rounded px-4 py-3 text-sm focus:outline-none focus:border-black" /></div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2"><label className="text-xs font-bold uppercase tracking-wider text-gray-700">Role</label><input type="text" value={formData.role} onChange={(e) => setFormData({...formData, role: e.target.value})} className="w-full border border-gray-300 rounded px-4 py-3 text-sm focus:outline-none focus:border-black" /></div>
                  <div className="space-y-2"><label className="text-xs font-bold uppercase tracking-wider text-gray-700">Year</label><input type="text" value={formData.year} onChange={(e) => setFormData({...formData, year: e.target.value})} className="w-full border border-gray-300 rounded px-4 py-3 text-sm focus:outline-none focus:border-black" /></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-gray-700">Display Index</label>
                    <input type="number" min={0} value={formData.display_index} onChange={(e) => setFormData({...formData, display_index: parseInt(e.target.value) || 0})} className="w-full border border-gray-300 rounded px-4 py-3 text-sm focus:outline-none focus:border-black" placeholder="0" />
                    <p className="text-xs text-gray-600">Lower number = higher priority. Projects with the same index are sorted by newest first.</p>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-gray-700">Project Link / Domain (Optional)</label>
                    <input type="text" value={formData.project_url} onChange={(e) => setFormData({...formData, project_url: e.target.value})} className="w-full border border-gray-300 rounded px-4 py-3 text-sm focus:outline-none focus:border-black" placeholder="https://example.com" />
                  </div>
                </div>
                <div className="space-y-2"><label className="text-xs font-bold uppercase tracking-wider text-gray-700">Description</label><textarea rows={5} value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} className="w-full border border-gray-300 rounded px-4 py-3 text-sm focus:outline-none focus:border-black" /></div>
              </div>

              {/* HOVER PREVIEW VIDEO */}
              <div className="space-y-4 border border-dashed border-gray-300 rounded-lg p-5 bg-gray-50/60">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-gray-700 block">
                    Hover Preview Video (Optional)
                  </label>
                  <p className="text-xs text-gray-500 mt-1">
                    Plays muted on hover in the Websites &amp; Systems showcase. Provide a hosted MP4/WebM URL or upload a video file.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-gray-600">Video URL</label>
                    <input
                      type="text"
                      value={formData.preview_video_url}
                      onChange={(e) => setFormData({ ...formData, preview_video_url: e.target.value })}
                      className="w-full border border-gray-300 rounded px-4 py-2.5 text-sm bg-white focus:outline-none focus:border-black"
                      placeholder="https://res.cloudinary.com/.../preview.mp4"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-gray-600">Or Upload Video File (.mp4, .webm)</label>
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        setSelectedVideoFile(file);
                      }}
                      className="w-full text-sm text-gray-500 file:mr-3 file:py-2 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-gray-200 file:text-gray-700 hover:file:bg-gray-300"
                    />
                    {selectedVideoFile && (
                      <span className="text-xs text-green-600 font-semibold block mt-1">
                        Selected: {selectedVideoFile.name} ({(selectedVideoFile.size / (1024 * 1024)).toFixed(1)} MB)
                      </span>
                    )}
                  </div>
                </div>

                {formData.preview_video_url && (
                  <div className="flex items-center gap-3 pt-2">
                    <video
                      src={formData.preview_video_url}
                      muted
                      playsInline
                      className="w-32 h-20 object-cover rounded border border-gray-200 bg-black"
                    />
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, preview_video_url: "" })}
                      className="text-xs text-red-600 hover:text-red-800 font-medium"
                    >
                      Clear Preview Video
                    </button>
                  </div>
                )}
              </div>

              {/* EXISTING IMAGES */}
              {editId && (existingMainImage || existingGalleryImages.length > 0) && (
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-gray-700">Existing Images</label>
                  <div className="flex flex-wrap gap-4 mb-4">
                    {existingMainImage && (
                      <div className="relative w-24 h-24 border border-gray-200 rounded overflow-hidden group bg-gray-50">
                        <Image src={existingMainImage} alt="Main" fill className="object-cover" />
                        <div className="absolute top-1 left-1 bg-black/60 text-white text-[10px] px-1.5 py-0.5 rounded uppercase font-bold z-10">Main</div>
                        <button type="button" onClick={() => setExistingMainImage(null)} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity z-10" title="Remove main image"><Trash2 className="w-3 h-3" /></button>
                      </div>
                    )}
                    {existingGalleryImages.map((img, idx) => (
                      <div key={idx} className="relative w-24 h-24 border border-gray-200 rounded overflow-hidden group bg-gray-50">
                        <Image src={img} alt={`Gallery ${idx}`} fill className="object-cover" />
                        <button type="button" onClick={() => setExistingGalleryImages(prev => prev.filter((_, i) => i !== idx))} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity z-10" title={`Remove gallery image ${idx + 1}`}><Trash2 className="w-3 h-3" /></button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* MULTI-FILE UPLOAD */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-gray-700">
                  {editId ? "Add More Images" : "Project Images"}
                </label>
                <div className="border border-gray-300 rounded px-4 py-3 bg-gray-50 border-dashed">
                  <input 
                    type="file" 
                    accept="image/*" 
                    multiple 
                    onChange={handleFileChange} 
                    className="w-full text-sm text-gray-500" 
                  />
                </div>
                <div className="flex justify-between items-start mt-1">
                    <p className="text-xs text-gray-600">* Hold Shift to select multiple images. First image is the cover.</p>
                    {selectedFiles.length > 0 && <span className="text-xs font-bold text-green-600">{selectedFiles.length} files selected</span>}
                </div>
                {uploadStatus && <p className="text-sm text-blue-600 font-medium animate-pulse mt-1">{uploadStatus}</p>}
              </div>

              <div className="pt-6 border-t border-gray-100 flex justify-end gap-3">
                {editId && <button type="button" onClick={resetForm} className="px-6 py-2.5 text-sm font-medium text-gray-600 hover:text-black">Cancel</button>}
                <button type="submit" disabled={loading} className="px-8 py-2.5 bg-black text-white text-sm font-medium rounded hover:bg-gray-800 transition-colors disabled:opacity-50 shadow-sm">
                  {loading ? (uploadStatus ? "Processing..." : "Saving...") : "Save Project"}
                </button>
              </div>
            </form>
          </div>
        )}
        {/* --- LIST VIEW --- */}
        {activeTab === "list" && (() => {
          const counts = {
            all: projects.length,
            website: projects.filter((p) => {
              const c = (p.category || "").toLowerCase();
              return c.includes("web") || c === "components";
            }).length,
            systems: projects.filter((p) => (p.category || "").toLowerCase().includes("system")).length,
            graphic: projects.filter((p) => {
              const c = (p.category || "").toLowerCase();
              return c.includes("graphic") || c.includes("poster") || c.includes("gfx") || c.includes("brand") || c.includes("pubmat");
            }).length,
            video: projects.filter((p) => {
              const c = (p.category || "").toLowerCase();
              return c.includes("video") || c.includes("reel") || c.includes("long form");
            }).length,
          };

          const filteredProjects = projects.filter((p) => {
            if (projectFilter === "all") return true;
            const cat = (p.category || "").toLowerCase();
            if (projectFilter === "website") return cat.includes("web") || cat === "components";
            if (projectFilter === "systems") return cat.includes("system");
            if (projectFilter === "graphic") return cat.includes("graphic") || cat.includes("poster") || cat.includes("gfx") || cat.includes("brand") || cat.includes("pubmat");
            if (projectFilter === "video") return cat.includes("video") || cat.includes("reel") || cat.includes("long form");
            return true;
          });

          return (
            <div className="space-y-6 animate-in fade-in duration-500">
              {/* Category Filter Pills & Add Shortcut */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-gray-200 rounded-lg p-3 shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setProjectFilter("all")}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-all ${
                      projectFilter === "all"
                        ? "bg-black text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    All ({counts.all})
                  </button>
                  <button
                    type="button"
                    onClick={() => setProjectFilter("website")}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-all ${
                      projectFilter === "website"
                        ? "bg-blue-600 text-white"
                        : "bg-blue-50 text-blue-700 hover:bg-blue-100"
                    }`}
                  >
                    Websites ({counts.website})
                  </button>
                  <button
                    type="button"
                    onClick={() => setProjectFilter("systems")}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-all ${
                      projectFilter === "systems"
                        ? "bg-emerald-600 text-white"
                        : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    }`}
                  >
                    Systems ({counts.systems})
                  </button>
                  <button
                    type="button"
                    onClick={() => setProjectFilter("graphic")}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-all ${
                      projectFilter === "graphic"
                        ? "bg-amber-600 text-white"
                        : "bg-amber-50 text-amber-800 hover:bg-amber-100"
                    }`}
                  >
                    Graphic Designs ({counts.graphic})
                  </button>
                  <button
                    type="button"
                    onClick={() => setProjectFilter("video")}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-all ${
                      projectFilter === "video"
                        ? "bg-purple-600 text-white"
                        : "bg-purple-50 text-purple-700 hover:bg-purple-100"
                    }`}
                  >
                    Video Edits ({counts.video})
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    if (projectFilter === "graphic") {
                      setFormData((prev) => ({ ...prev, category: "Graphic Design" }));
                    } else if (projectFilter === "systems") {
                      setFormData((prev) => ({ ...prev, category: "Systems" }));
                    } else if (projectFilter === "website") {
                      setFormData((prev) => ({ ...prev, category: "Website" }));
                    }
                    setActiveTab("add");
                  }}
                  className="px-4 py-1.5 bg-black text-white text-xs font-bold rounded-md hover:bg-gray-800 transition-colors shadow-sm ml-auto"
                >
                  + Add {projectFilter === "graphic" ? "Graphic Design" : projectFilter === "systems" ? "System" : projectFilter === "website" ? "Website" : "Project"}
                </button>
              </div>

              {/* Table */}
              <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
                {filteredProjects.length === 0 ? (
                  <div className="p-12 text-center text-gray-400">
                    <p className="font-medium text-gray-600">
                      No {projectFilter === "graphic" ? "graphic design" : ""} projects found in this view.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        resetForm();
                        if (projectFilter === "graphic") {
                          setFormData((prev) => ({ ...prev, category: "Graphic Design" }));
                        }
                        setActiveTab("add");
                      }}
                      className="mt-4 px-4 py-2 bg-black text-white text-xs font-bold rounded hover:bg-gray-800"
                    >
                      Add {projectFilter === "graphic" ? "Graphic Design" : "Project"} Now
                    </button>
                  </div>
                ) : (
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-gray-500 uppercase bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-6 py-4 font-medium text-gray-700">Preview</th>
                        <th className="px-6 py-4 font-medium text-gray-700">Title</th>
                        <th className="px-4 py-4 font-medium text-gray-700 text-center">Index</th>
                        <th className="px-6 py-4 font-medium text-right text-gray-700">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProjects.map((project) => (
                        <tr key={project.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-3 w-24">
                            <div className="w-16 h-12 relative bg-gray-100 rounded overflow-hidden border border-gray-200 group">
                              {project.image_url ? <Image src={project.image_url} alt="" fill className="object-cover" /> : "No Img"}
                              {project.gallery_urls && project.gallery_urls.length > 1 && (
                                 <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                    <Layers className="w-5 h-5 text-white drop-shadow-md" />
                                 </div>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-3">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-gray-900 text-base">{project.title}</span>
                              {project.preview_video_url && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-purple-100 text-purple-700 border border-purple-200">
                                  Video
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 text-gray-700 text-sm font-bold border border-gray-200">{project.display_index}</span>
                          </td>

                          <td className="px-6 py-3 text-right">
                            <div className="flex items-center justify-end gap-6">
                                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide border ${getCategoryColor(project.category)}`}>{project.category}</span>
                                <div className="flex items-center gap-4">
                                    <button onClick={() => handleEdit(project)} className="text-blue-600 hover:text-blue-800 font-bold">Edit</button>
                                    <button onClick={() => handleDelete(project.id)} className="text-gray-400 hover:text-red-600 font-medium">Delete</button>
                                </div>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          );
        })()}

        {/* --- FEATURED PROJECTS DEDICATED VIEW --- */}
        {activeTab === "featured" && (
          <FeaturedProjectsManager
            projects={projects}
            uploadFilesClientSide={uploadFilesClientSide}
          />
        )}

        {/* --- HARDWARE PROJECTS DEDICATED VIEW --- */}
        {activeTab === "hardware" && (
          <HardwareManager
            projects={projects as any}
            onRefreshProjects={fetchProjects}
            uploadFilesClientSide={uploadFilesClientSide}
            uploadVideoClientSide={uploadVideoClientSide}
          />
        )}

        {/* --- GRAPHIC DESIGNS DEDICATED VIEW --- */}
        {activeTab === "graphic-designs" && (
          <div className="space-y-8 animate-in fade-in duration-500 text-gray-900">
            <div className="bg-white border border-gray-200 rounded-lg p-8 shadow-sm">
              <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-100">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    {editId ? "Edit Graphic Design" : "Add New Graphic Design"}
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Upload posters, pubmats, GFX, or branding mockups. Multi-image uploads create a lightbox gallery.
                  </p>
                </div>
                {editId && (
                  <button
                    type="button"
                    onClick={() => {
                      resetForm();
                      setFormData((prev) => ({ ...prev, category: "Graphic Design" }));
                    }}
                    className="text-xs font-semibold text-gray-500 hover:text-black"
                  >
                    Cancel Editing
                  </button>
                )}
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-gray-700">Sub-Category</label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full border border-gray-300 rounded px-4 py-3 text-sm bg-white focus:outline-none focus:border-black"
                    >
                      <option value="Graphic Design">Graphic Design (General)</option>
                      <option value="Posters/Pubmats">Posters/Pubmats</option>
                      <option value="GFX">GFX</option>
                      <option value="Branding">Branding</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-gray-700">Title</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Festival Poster or Brand Identity"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      className="w-full border border-gray-300 rounded px-4 py-3 text-sm focus:outline-none focus:border-black"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-gray-700">Client / Role (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. Lead Visual Designer"
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      className="w-full border border-gray-300 rounded px-4 py-3 text-sm focus:outline-none focus:border-black"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-gray-700">Year</label>
                    <input
                      type="text"
                      placeholder="e.g. 2026"
                      value={formData.year}
                      onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                      className="w-full border border-gray-300 rounded px-4 py-3 text-sm focus:outline-none focus:border-black"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-gray-700">Display Index</label>
                    <input
                      type="number"
                      min={0}
                      value={formData.display_index}
                      onChange={(e) => setFormData({ ...formData, display_index: parseInt(e.target.value) || 0 })}
                      className="w-full border border-gray-300 rounded px-4 py-3 text-sm focus:outline-none focus:border-black"
                      placeholder="0"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-gray-700">Description (Optional)</label>
                  <textarea
                    rows={3}
                    placeholder="Brief description of the design concept, tools used, or client brief..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full border border-gray-300 rounded px-4 py-3 text-sm focus:outline-none focus:border-black"
                  />
                </div>

                {/* Existing Images */}
                {editId && (existingMainImage || existingGalleryImages.length > 0) && (
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-gray-700">Existing Images</label>
                    <div className="flex flex-wrap gap-4 mb-4">
                      {existingMainImage && (
                        <div className="relative w-24 h-28 border border-gray-200 rounded-lg overflow-hidden group bg-gray-50">
                          <Image src={existingMainImage} alt="Main" fill className="object-cover" />
                          <div className="absolute top-1 left-1 bg-black/60 text-white text-[10px] px-1.5 py-0.5 rounded uppercase font-bold z-10">Cover</div>
                          <button type="button" onClick={() => setExistingMainImage(null)} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity z-10" title="Remove cover image"><Trash2 className="w-3 h-3" /></button>
                        </div>
                      )}
                      {existingGalleryImages.map((img, idx) => (
                        <div key={idx} className="relative w-24 h-28 border border-gray-200 rounded-lg overflow-hidden group bg-gray-50">
                          <Image src={img} alt={`Slide ${idx}`} fill className="object-cover" />
                          <button type="button" onClick={() => setExistingGalleryImages(prev => prev.filter((_, i) => i !== idx))} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity z-10" title={`Remove slide ${idx + 1}`}><Trash2 className="w-3 h-3" /></button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Multi-file Upload */}
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-gray-700">
                    {editId ? "Add More Design Images" : "Design Images (Posters / Graphics)"}
                  </label>
                  <div className="border border-gray-300 rounded px-4 py-3 bg-gray-50 border-dashed">
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleFileChange}
                      className="w-full text-sm text-gray-500"
                    />
                  </div>
                  <div className="flex justify-between items-start mt-1">
                    <p className="text-xs text-gray-400">* Select one or multiple images. Each image will be displayed individually in the collage.</p>
                    {selectedFiles.length > 0 && <span className="text-xs font-bold text-green-600">{selectedFiles.length} files selected</span>}
                  </div>
                  {uploadStatus && <p className="text-sm text-blue-600 font-medium animate-pulse mt-1">{uploadStatus}</p>}
                </div>

                <div className="pt-4 border-t border-gray-100 flex justify-end gap-3">
                  {editId && (
                    <button
                      type="button"
                      onClick={() => {
                        resetForm();
                        setFormData((prev) => ({ ...prev, category: "Graphic Design" }));
                      }}
                      className="px-6 py-2.5 text-sm font-medium text-gray-600 hover:text-black"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-8 py-2.5 bg-black text-white text-sm font-medium rounded hover:bg-gray-800 transition-colors disabled:opacity-50 shadow-sm"
                  >
                    {loading ? (uploadStatus ? "Processing..." : "Saving...") : editId ? "Update Graphic Design" : "Save Graphic Design"}
                  </button>
                </div>
              </form>
            </div>

            {/* List of Graphic Designs */}
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
                <h3 className="font-bold text-sm text-gray-900 uppercase tracking-wider">
                  Published Graphic Designs ({projects.filter(p => {
                    const c = (p.category || "").toLowerCase();
                    return c.includes("graphic") || c.includes("poster") || c.includes("gfx") || c.includes("brand") || c.includes("pubmat");
                  }).length})
                </h3>
              </div>

              {projects.filter(p => {
                const c = (p.category || "").toLowerCase();
                return c.includes("graphic") || c.includes("poster") || c.includes("gfx") || c.includes("brand") || c.includes("pubmat");
              }).length === 0 ? (
                <div className="p-12 text-center text-gray-400">
                  <p>No graphic design items created yet. Use the form above to add your first design.</p>
                </div>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-gray-500 uppercase bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-4 font-medium text-gray-700">Preview</th>
                      <th className="px-6 py-4 font-medium text-gray-700">Title</th>
                      <th className="px-4 py-4 font-medium text-gray-700 text-center">Index</th>
                      <th className="px-6 py-4 font-medium text-right text-gray-700">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projects
                      .filter(p => {
                        const c = (p.category || "").toLowerCase();
                        return c.includes("graphic") || c.includes("poster") || c.includes("gfx") || c.includes("brand") || c.includes("pubmat");
                      })
                      .map((project) => (
                        <tr key={project.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-3 w-24">
                            <div className="w-16 h-20 relative bg-gray-100 rounded overflow-hidden border border-gray-200 group">
                              {project.image_url ? (
                                <Image src={project.image_url} alt="" fill className="object-cover" />
                              ) : (
                                "No Img"
                              )}
                              {project.gallery_urls && project.gallery_urls.length > 1 && (
                                <div className="absolute bottom-1 right-1 bg-black/70 text-white text-[9px] px-1 py-0.5 rounded font-mono flex items-center gap-0.5">
                                  <Layers size={9} /> {project.gallery_urls.length}
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-3">
                            <p className="font-medium text-gray-900 text-base">{project.title}</p>
                            {project.role && <p className="text-xs text-gray-400">{project.role} {project.year ? `(${project.year})` : ""}</p>}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 text-gray-700 text-sm font-bold border border-gray-200">
                              {project.display_index}
                            </span>
                          </td>
                          <td className="px-6 py-3 text-right">
                            <div className="flex items-center justify-end gap-6">
                              <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide border ${getCategoryColor(project.category)}`}>
                                {project.category}
                              </span>
                              <div className="flex items-center gap-4">
                                <button
                                  onClick={() => {
                                    handleEdit(project);
                                    setActiveTab("graphic-designs");
                                    window.scrollTo({ top: 0, behavior: "smooth" });
                                  }}
                                  className="text-blue-600 hover:text-blue-800 font-bold"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleDelete(project.id)}
                                  className="text-gray-400 hover:text-red-600 font-medium"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* --- TECH STACK VIEW --- */}
        {activeTab === "tech-stack" && (
          <div className="space-y-6 animate-in fade-in duration-500 text-gray-900">
            {techStackError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                {techStackError}
              </div>
            )}

            <div className="bg-white border border-gray-200 rounded-lg p-8 shadow-sm text-gray-900">
              <form onSubmit={handleTechSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_1.5fr] gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-gray-700">Tech Name</label>
                    <input
                      type="text"
                      required
                      value={techFormData.name}
                      onChange={(e) => setTechFormData({ ...techFormData, name: e.target.value })}
                      className="w-full border border-gray-300 rounded px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 bg-white focus:outline-none focus:border-black"
                      placeholder="Next.js"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-gray-700">Kind</label>
                    <select
                      value={techFormData.kind}
                      onChange={(e) => setTechFormData({ ...techFormData, kind: e.target.value })}
                      className="w-full border border-gray-300 rounded px-4 py-3 text-sm text-gray-900 bg-white focus:outline-none focus:border-black"
                    >
                      {TECH_STACK_KINDS.map((kind) => (
                        <option key={kind} value={kind}>{kind}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-gray-700">Logo</label>
                    <div className="border border-gray-300 rounded px-4 py-3 bg-gray-50 border-dashed">
                      <input
                        type="file"
                        accept="image/*"
                        required={!techFormData.logo_url}
                        onChange={handleTechLogoChange}
                        className="w-full text-sm text-gray-600"
                      />
                    </div>
                    {techFormData.logo_url && !selectedTechLogo && (
                      <p className="text-xs text-gray-400">Current logo will stay unless you upload a new one.</p>
                    )}
                    {selectedTechLogo && <p className="text-xs font-bold text-green-600">{selectedTechLogo.name}</p>}
                    {uploadStatus && <p className="text-sm text-blue-600 font-medium animate-pulse">{uploadStatus}</p>}
                  </div>
                </div>

                <div className="pt-6 border-t border-gray-100 flex justify-end gap-3">
                  {techEditId && <button type="button" onClick={resetTechForm} className="px-6 py-2.5 text-sm font-medium text-gray-600 hover:text-black">Cancel</button>}
                  <button type="submit" disabled={loading} className="px-8 py-2.5 bg-black text-white text-sm font-medium rounded hover:bg-gray-800 transition-colors disabled:opacity-50 shadow-sm">
                    {loading ? "Saving..." : techEditId ? "Update Tech" : "Add Tech"}
                  </button>
                </div>
              </form>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm text-gray-900">
              {techStack.length === 0 ? <div className="p-12 text-center text-gray-400"><p>No tech stack items yet.</p></div> : (
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-gray-500 uppercase bg-gray-50 border-b border-gray-200">
                    <tr><th className="px-6 py-4 font-medium text-gray-700">Logo</th><th className="px-6 py-4 font-medium text-gray-700">Name</th><th className="px-6 py-4 font-medium text-gray-700">Kind</th><th className="px-6 py-4 font-medium text-right text-gray-700">Actions</th></tr>
                  </thead>
                  <tbody>
                    {techStack.map((item) => (
                      <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-3 w-24">
                          <div className="w-12 h-12 relative bg-gray-100 rounded overflow-hidden border border-gray-200">
                            <Image src={item.logo_url} alt="" fill className="object-contain p-2" />
                          </div>
                        </td>
                        <td className="px-6 py-3 font-medium text-gray-900 text-base">{item.name}</td>
                        <td className="px-6 py-3">
                          <span className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-gray-600">
                            {item.kind || "Tools"}
                          </span>
                        </td>
                        <td className="px-6 py-3 text-right">
                          <div className="flex items-center justify-end gap-4">
                            <button onClick={() => handleEditTech(item)} className="text-blue-600 hover:text-blue-800 font-bold">Edit</button>
                            <button onClick={() => handleDeleteTech(item.id)} className="text-gray-400 hover:text-red-600 font-medium">Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* --- CLIENTS VIEW --- */}
        {activeTab === "clients" && (
          <div className="space-y-6 animate-in fade-in duration-500 text-gray-900">
            {clientsError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                {clientsError}
              </div>
            )}

            <div className="bg-white border border-gray-200 rounded-lg p-8 shadow-sm text-gray-900">
              <form onSubmit={handleClientSubmit} className="space-y-6">
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div className="space-y-2">
                    <label htmlFor="client-name" className="text-xs font-bold uppercase tracking-wider text-gray-700">Client Name</label>
                    <input
                      id="client-name"
                      type="text"
                      required
                      maxLength={120}
                      value={clientFormData.name}
                      onChange={(e) => setClientFormData({ ...clientFormData, name: e.target.value })}
                      className="w-full border border-gray-300 rounded px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 bg-white focus:outline-none focus:border-black"
                      placeholder="Client or brand name"
                    />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="client-website" className="text-xs font-bold uppercase tracking-wider text-gray-700">Website URL (Optional)</label>
                    <input
                      id="client-website"
                      type="url"
                      value={clientFormData.website_url}
                      onChange={(e) => setClientFormData({ ...clientFormData, website_url: e.target.value })}
                      className="w-full border border-gray-300 rounded px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 bg-white focus:outline-none focus:border-black"
                      placeholder="https://example.com"
                    />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="client-display-index" className="text-xs font-bold uppercase tracking-wider text-gray-700">Display Index</label>
                    <input
                      id="client-display-index"
                      type="number"
                      min={0}
                      max={10000}
                      required
                      value={clientFormData.display_index}
                      onChange={(e) => setClientFormData({ ...clientFormData, display_index: Number(e.target.value) || 0 })}
                      className="w-full border border-gray-300 rounded px-4 py-3 text-sm text-gray-900 bg-white focus:outline-none focus:border-black"
                    />
                    <p className="text-xs text-gray-600">Lower numbers appear earlier in the scroll.</p>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="client-logo" className="text-xs font-bold uppercase tracking-wider text-gray-700">Logo</label>
                    <div className="border border-gray-300 rounded px-4 py-3 bg-gray-50 border-dashed">
                      <input
                        id="client-logo"
                        type="file"
                        accept="image/*"
                        required={!clientFormData.logo_url}
                        onChange={handleClientLogoChange}
                        className="w-full text-sm text-gray-600"
                      />
                    </div>
                    {clientFormData.logo_url && !selectedClientLogo && (
                      <p className="text-xs text-gray-400">Current logo will stay unless you upload a new one.</p>
                    )}
                    {selectedClientLogo && (
                      <p className="text-xs font-bold text-green-600">{selectedClientLogo.name}</p>
                    )}
                  </div>
                </div>

                <label className="flex w-fit items-center gap-3 text-sm font-medium text-gray-700">
                  <input
                    type="checkbox"
                    checked={clientFormData.is_visible}
                    onChange={(e) => setClientFormData({ ...clientFormData, is_visible: e.target.checked })}
                    className="size-4 rounded border-gray-300"
                  />
                  Show this client on the public site
                </label>

                {uploadStatus && <p className="text-sm text-blue-600 font-medium animate-pulse">{uploadStatus}</p>}

                <div className="pt-6 border-t border-gray-100 flex justify-end gap-3">
                  {clientEditId && <button type="button" onClick={resetClientForm} className="px-6 py-2.5 text-sm font-medium text-gray-600 hover:text-black">Cancel</button>}
                  <button type="submit" disabled={loading} className="px-8 py-2.5 bg-black text-white text-sm font-medium rounded hover:bg-gray-800 transition-colors disabled:opacity-50 shadow-sm">
                    {loading ? "Saving..." : clientEditId ? "Update Client" : "Add Client"}
                  </button>
                </div>
              </form>
            </div>

            <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm text-gray-900">
              {clients.length === 0 ? <div className="p-12 text-center text-gray-400"><p>No client logos yet.</p></div> : (
                <table className="w-full min-w-[760px] text-sm text-left">
                  <thead className="text-xs text-gray-500 uppercase bg-gray-50 border-b border-gray-200">
                    <tr><th className="px-6 py-4 font-medium text-gray-700">Logo</th><th className="px-6 py-4 font-medium text-gray-700">Client</th><th className="px-6 py-4 font-medium text-gray-700">Order</th><th className="px-6 py-4 font-medium text-gray-700">Status</th><th className="px-6 py-4 font-medium text-right text-gray-700">Actions</th></tr>
                  </thead>
                  <tbody>
                    {clients.map((item) => (
                      <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-3 w-28">
                          <div className="relative h-12 w-20 overflow-hidden rounded border border-gray-200 bg-gray-50">
                            <Image src={item.logo_url} alt={`${item.name} logo`} fill className="object-contain p-1.5" sizes="80px" />
                          </div>
                        </td>
                        <td className="px-6 py-3">
                          <p className="font-medium text-gray-900 text-base">{item.name}</p>
                          {item.website_url && <p className="max-w-60 truncate text-xs text-gray-400">{item.website_url}</p>}
                        </td>
                        <td className="px-6 py-3 font-mono text-gray-600">{item.display_index}</td>
                        <td className="px-6 py-3">
                          <span className={`rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wide ${item.is_visible ? "border-green-200 bg-green-50 text-green-700" : "border-gray-200 bg-gray-50 text-gray-500"}`}>
                            {item.is_visible ? "Visible" : "Hidden"}
                          </span>
                        </td>
                        <td className="px-6 py-3 text-right">
                          <div className="flex items-center justify-end gap-4">
                            <button onClick={() => handleEditClient(item)} className="text-blue-600 hover:text-blue-800 font-bold">Edit</button>
                            <button onClick={() => handleDeleteClient(item.id)} className="text-gray-400 hover:text-red-600 font-medium">Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* --- INQUIRIES VIEW --- */}
        {activeTab === "inquiries" && (
          <div className="space-y-4 animate-in fade-in duration-500">
             {inquiries.length === 0 ? <div className="bg-white p-12 text-center text-gray-400 rounded-lg border border-gray-200"><p>No messages yet.</p></div> : 
               inquiries.map((msg) => (
                 <div key={msg.id} className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm relative">
                    <div className="flex justify-between items-start mb-4">
                       <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center"><Mail className="w-5 h-5" /></div>
                          <div><h3 className="font-bold text-gray-900">{msg.name}</h3><p className="text-sm text-gray-500">{msg.email}</p></div>
                       </div>
                       <div className="text-right"><span className="text-xs text-gray-400 font-mono">{new Date(msg.created_at).toLocaleDateString()}</span></div>
                    </div>
                    <div className="bg-gray-50 p-4 rounded text-gray-700 text-sm leading-relaxed mb-4">{msg.message}</div>
                    <div className="flex justify-end"><button onClick={() => handleDeleteInquiry(msg.id)} className="flex items-center gap-2 text-red-500 hover:text-red-700 text-sm font-medium"><Trash2 className="w-4 h-4" /> Delete</button></div>
                 </div>
               ))
             }
          </div>
        )}

      </main>
    </div>
  );
}
