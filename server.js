const express = require('express');
const session = require('express-session');
const bcrypt = require('bcrypt');
const db = require('./db');

const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

app.use(session({
    secret: 'secret-key',
    resave: false,
    saveUninitialized: false
}));


app.listen(3000, () => {
    console.log("Server running on http://localhost:3000");
});


app.get('/dashboard', (req, res) => {
    if (!req.session.userId) {
        return res.redirect('/login.html');
    }
    res.sendFile(__dirname + '/public/dashboard.html');
});

app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/login.html');
});


app.post('/signup', async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.send("All fields are required");
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);

        const sql = "INSERT INTO users (name, email, password) VALUES (?, ?, ?)";

        db.query(sql, [name, email, hashedPassword], (err, result) => {

            if (err) {
                if (err.code === 'ER_DUP_ENTRY') {
                    return res.send("Email already exists ❌");
                }
                console.log("FULL ERROR:", err);
                return res.send("Database error");
            }

            res.send("User registered successfully ✅");
        });

    } catch (error) {
        console.log(error);
        res.send("Server error");
    }
});

app.post('/login', (req, res) => {
    const { email, password } = req.body;

    db.query(
        "SELECT * FROM users WHERE email = ?",
        [email],
        async (err, results) => {
            if (results.length === 0) {
                return res.send("User not found");
            }

            const user = results[0];
            const match = await bcrypt.compare(password, user.password);

            if (match) {
                res.send("Login successful!");
            } else {
                res.send("Wrong password");
            }
        }
    );
});

