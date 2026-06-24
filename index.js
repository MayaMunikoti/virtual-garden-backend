const express = require("express");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { PrismaClient } = require("@prisma/client");

const app = express();
const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || "secret";

// -------------------- AUTH --------------------

// SIGNUP
app.post("/signup", async (req, res) => {
    const { name, password } = req.body;

    const existing = await prisma.user.findUnique({ where: { name } });
    if (existing) return res.json({ success: false, message: "User exists" });

    const hashed = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
        data: {
            name,
            password: hashed
        }
    });

    res.json({ success: true, userId: user.id });
});

// LOGIN
app.post("/login", async (req, res) => {
    const { name, password } = req.body;

    const user = await prisma.user.findUnique({ where: { name } });
    if (!user) return res.json({ success: false, message: "No user" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.json({ success: false, message: "Wrong password" });

    const token = jwt.sign({ userId: user.id }, JWT_SECRET);

    res.json({ success: true, token, userId: user.id });
});

// -------------------- POSTS --------------------

// CREATE POST
app.post("/posts", async (req, res) => {
    const { token, title, text, mood } = req.body;

    const decoded = jwt.verify(token, JWT_SECRET);

    const wordCount = text.trim().split(/\s+/).length;

    const post = await prisma.post.create({
        data: {
            title,
            text,
            mood,
            wordCount,
            userId: decoded.userId
        }
    });

    res.json(post);
});

// GET USER POSTS
app.post("/my-posts", async (req, res) => {
    const { token } = req.body;

    const decoded = jwt.verify(token, JWT_SECRET);

    const posts = await prisma.post.findMany({
        where: { userId: decoded.userId }
    });

    res.json(posts);
});

// UPDATE POST
app.put("/posts/:id", async (req, res) => {
    const { id } = req.params;
    const { title, text, mood } = req.body;

    const wordCount = text.trim().split(/\s+/).length;

    const post = await prisma.post.update({
        where: { id },
        data: {
            title,
            text,
            mood,
            wordCount
        }
    });

    res.json(post);
});

// DELETE POST
app.delete("/posts/:id", async (req, res) => {
    const { id } = req.params;

    await prisma.post.delete({
        where: { id }
    });

    res.json({ success: true });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on ${PORT}`);
});