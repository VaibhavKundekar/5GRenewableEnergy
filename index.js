// Navbar toggle for mobile view
const menuToggle = document.getElementById("menu-toggle");
const navLinks = document.getElementById("nav-links");
const links = document.querySelectorAll("#nav-links a"); // ✅ select all nav links

menuToggle.addEventListener("click", () => {
  navLinks.classList.toggle("active");
});

// Close menu when any link is clicked
links.forEach(link => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("active"); // remove the active class
  });
});



document.addEventListener("DOMContentLoaded", function() {
  AOS.init({
    duration: 1000,
    once: true
  });
});