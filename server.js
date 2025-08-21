const express = require("express");
const mongoose = require("mongoose");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const path = require("path");

const User = require("./models/user");
const Todo = require("./models/todo");
const auth = require("./middleware/auth");

const app = express();

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(session({
  secret: "mysecret",
  resave: false,
  saveUninitialized: false
}));
app.set("view engine", "ejs");
app.use(express.static(path.join(__dirname, "public")));

// MongoDB connection
mongoose.connect("mongodb://127.0.0.1:27017/todoapp")
  .then(() => console.log("✅ MongoDB Connected"))
  .catch(err => console.log(err));

// Routes
app.get("/", (req, res) => {
  res.redirect("/login");
});

// Signup
app.get("/signup", (req, res) => {
  res.render("signup");
});

app.post("/signup", async (req, res) => {
  const { username, password } = req.body;
  const hash = await bcrypt.hash(password, 10);
  try {
    await User.create({ username, password: hash });
    res.redirect("/login");
  } catch {
    res.send("User already exists!");
  }
});

// Login
app.get("/login", (req, res) => {
  res.render("login");
});

app.post("/login", async (req, res) => {
  const { username, password } = req.body;
  const user = await User.findOne({ username });
  if (!user) return res.send("User not found!");

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) return res.send("Invalid password!");

  req.session.userId = user._id;
  res.redirect("/dashboard");
});

// Logout
app.get("/logout", (req, res) => {
  req.session.destroy();
  res.redirect("/login");
});

// Dashboard (show todos)
app.get("/dashboard", auth, async (req, res) => {
  const todos = await Todo.find({ userId: req.session.userId });
  const user = await User.findById(req.session.userId);
  res.render("dashboard", { todos, user });
});

// ✅ Add todo
app.post("/add-todo", auth, async (req, res) => {
  await Todo.create({ userId: req.session.userId, task: req.body.task });
  res.redirect("/dashboard");
});

// ✅ Mark complete (toggle)
app.post("/complete-todo/:id", auth, async (req, res) => {
  const todo = await Todo.findOne({ _id: req.params.id, userId: req.session.userId });
  if (todo) {
    todo.completed = !todo.completed;
    await todo.save();
  }
  res.redirect("/dashboard");
});

// ✅ Delete
app.post("/delete-todo/:id", auth, async (req, res) => {
  await Todo.findOneAndDelete({ _id: req.params.id, userId: req.session.userId });
  res.redirect("/dashboard");
});

// Start server
app.listen(3000, () => {
  console.log("🚀 Server running on http://localhost:3000");
});
