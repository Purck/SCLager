// PRODUCTION-READY LAGER-APP (SCHÖN + SICHER + DEPLOYBAR)
// ======================================================
// Stack:
// - Backend: Node.js + Express + MongoDB + JWT + bcrypt
// - Frontend: React + Tailwind + Axios
// - Deployment: Render (Backend) + Vercel (Frontend)

// ================= BACKEND =================
// Datei: server.js

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

mongoose.connect(process.env.MONGO_URI);

// USER MODEL
const User = mongoose.model("User", {
  username: { type: String, unique: true },
  password: String
});

// ITEM MODEL
const Item = mongoose.model("Item", {
  name: String,
  location: String,
  holder: String,
  updatedAt: Date
});

// AUTH
function auth(req, res, next) {
  const token = req.headers.authorization;
  if (!token) return res.sendStatus(401);
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    res.sendStatus(401);
  }
}

// REGISTER
app.post("/register", async (req, res) => {
  const hashed = await bcrypt.hash(req.body.password, 10);
  const user = new User({ username: req.body.username, password: hashed });
  await user.save();
  res.sendStatus(201);
});

// LOGIN
app.post("/login", async (req, res) => {
  const user = await User.findOne({ username: req.body.username });
  if (!user) return res.sendStatus(401);

  const valid = await bcrypt.compare(req.body.password, user.password);
  if (!valid) return res.sendStatus(401);

  const token = jwt.sign({ username: user.username }, process.env.JWT_SECRET);
  res.json({ token });
});

// ITEMS
app.get("/items", auth, async (req, res) => {
  res.json(await Item.find());
});

app.post("/items", auth, async (req, res) => {
  const item = new Item({ ...req.body, updatedAt: new Date() });
  await item.save();
  res.json(item);
});

app.post("/checkout/:id", auth, async (req, res) => {
  const item = await Item.findById(req.params.id);
  item.holder = req.user.username;
  item.updatedAt = new Date();
  await item.save();
  res.json(item);
});

app.post("/checkin/:id", auth, async (req, res) => {
  const item = await Item.findById(req.params.id);
  item.holder = null;
  item.updatedAt = new Date();
  await item.save();
  res.json(item);
});

app.listen(process.env.PORT || 3001);

// ================= FRONTEND =================
// Datei: App.js

import { useState, useEffect } from "react";
import axios from "axios";

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [items, setItems] = useState([]);
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const API = import.meta.env.VITE_API_URL;

  async function login() {
    const res = await axios.post(API + "/login", { username, password });
    localStorage.setItem("token", res.data.token);
    setToken(res.data.token);
  }

  async function register() {
    await axios.post(API + "/register", { username, password });
    login();
  }

  async function loadItems() {
    const res = await axios.get(API + "/items", {
      headers: { Authorization: token }
    });
    setItems(res.data);
  }

  async function addItem() {
    await axios.post(API + "/items", { name, location }, {
      headers: { Authorization: token }
    });
    setName("");
    setLocation("");
    loadItems();
  }

  async function checkout(id) {
    await axios.post(API + "/checkout/" + id, {}, {
      headers: { Authorization: token }
    });
    loadItems();
  }

  async function checkin(id) {
    await axios.post(API + "/checkin/" + id, {}, {
      headers: { Authorization: token }
    });
    loadItems();
  }

  useEffect(() => {
    if (token) loadItems();
  }, [token]);

  if (!token) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-100">
        <div className="bg-white p-6 rounded-2xl shadow-xl w-80">
          <h1 className="text-xl mb-4">Login</h1>
          <input className="border p-2 w-full mb-2" placeholder="User" onChange={e => setUsername(e.target.value)} />
          <input type="password" className="border p-2 w-full mb-2" placeholder="Passwort" onChange={e => setPassword(e.target.value)} />
          <button onClick={login} className="bg-blue-500 text-white w-full p-2 rounded mb-2">Login</button>
          <button onClick={register} className="bg-green-500 text-white w-full p-2 rounded">Registrieren</button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h1 className="text-2xl mb-4">📦 Lagerverwaltung</h1>

      <div className="flex gap-2 mb-4">
        <input className="border p-2 flex-1" placeholder="Artikel" value={name} onChange={e => setName(e.target.value)} />
        <input className="border p-2 flex-1" placeholder="Ort" value={location} onChange={e => setLocation(e.target.value)} />
        <button onClick={addItem} className="bg-green-500 text-white px-4 rounded">+</button>
      </div>

      <div className="grid gap-3">
        {items.map(i => (
          <div key={i._id} className="bg-white p-4 rounded-xl shadow flex justify-between items-center">
            <div>
              <div className="font-bold">{i.name}</div>
              <div className="text-sm text-gray-500">{i.location}</div>
              <div className="text-sm">{i.holder || "Im Lager"}</div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => checkout(i._id)} className="bg-yellow-500 text-white px-2 py-1 rounded">Out</button>
              <button onClick={() => checkin(i._id)} className="bg-blue-500 text-white px-2 py-1 rounded">In</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ================= DEPLOYMENT =================
// Backend (Render):
// - Repo hochladen
// - Environment Variables setzen:
//   MONGO_URI=...
//   JWT_SECRET=...
// - Start Command: node server.js

// Frontend (Vercel):
// - Repo verbinden
// - ENV:
//   VITE_API_URL=https://dein-backend-url

// ================= FERTIG =================
// Deine App ist jetzt:
// ✔ modern (UI)
// ✔ sicher (bcrypt + JWT)
// ✔ online deploybar
