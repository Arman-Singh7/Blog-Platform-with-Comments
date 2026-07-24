Nexus Blog Platform
A full-stack, lightweight blog platform built with Node.js, Express, SQLite, and Vanilla JavaScript. This project features a premium, responsive dark-mode UI with glassmorphism design, secure JWT authentication, and full CRUD capabilities for blog posts and comments.

Features
User Authentication: Secure registration and login using bcrypt for password hashing and jsonwebtoken (JWT) for stateless session management.
Content Management: Authenticated users can create, edit, and delete their own blog posts.
Interactive Comments: Users can engage with posts by leaving comments.
Premium User Interface: A dynamic Single Page Application (SPA) built with Vanilla JavaScript, featuring smooth transitions, micro-animations, and a modern glassmorphism aesthetic.
Persistent Storage: Fully integrated SQLite database for reliable data persistence.
Tech Stack
Frontend: HTML5, CSS3 (Custom Variables, Flexbox/Grid), Vanilla JavaScript (ES6+), Google Fonts (Inter)
Backend: Node.js, Express.js
Database: SQLite3
Security: bcrypt, jsonwebtoken
Installation & Setup
Navigate to the project directory (or clone the repository if applicable):

bash

cd "10. Blog Platform with Comments"
Install dependencies:

bash

npm install
(This installs express, sqlite3, bcrypt, and jsonwebtoken)

Start the server:

bash

npm start
Access the application: Open your browser and navigate to http://localhost:3000.

Usage Guide
Home Feed: View the latest posts created by users on the platform.
Registration/Login: Click "Login" in the navigation bar to sign up for a new account or log into an existing one.
Creating Posts: Once logged in, click "New Post" to share your thoughts.
Managing Posts: Click on any of your own posts to enter the single-post view, where you'll find options to Edit or Delete the post.
Commenting: Navigate to any post's detailed view to read existing comments and add your own.

License
This project is open-source and available for educational and personal use.
