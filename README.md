# Comments System (PHP + JS + Bootstrap 5 + AJAX/JSON)

A lightweight and flexible comments system built with **PHP**, **JavaScript**, **Bootstrap 5**, and **AJAX/JSON** for dynamic interactions. Designed for easy integration into any website.  

The system includes two main pages: a public comments page and an admin panel for managing comments and categories.  

---

## 📝 Features

### 1. Public Comments Page
- Display existing comments dynamically via AJAX.
- Add new comments without page reload.
- Assign comments to multiple categories.
- Upload images with comments.
- Responsive design with Bootstrap 5.

**Empty Comments Page**  
![Empty Comments Page](images/reviews_empty.png)  

**Comments Page with Examples**  
![Comments Example](images/reviews_example.png)  

**Screenshot of Newly Added Comment**  
![New Comment](images/review-new.png)  

**Screenshot of Edited Comment on Comments Page**  
![Edited Comment](images/review-corrected.png)  

---

### 2. Admin Panel
- Manage comment categories (add, edit, delete).
- Edit or delete existing comments.
- Upload new images or remove existing images attached to comments.
- Dynamic interactions using AJAX and JSON.
- Edit comments in modal windows for fast workflow.
- User-friendly interface with Bootstrap 5.

**Empty Admin Panel**  
![Admin Empty](images/admin_empty.png)  

**Admin Panel with Examples**  
![Admin Example](images/admin_example.png)  

**Edit Comment in Modal**  
![Admin Modal Edit](images/admin_modal_edit.png)  

**Edited Comment in Admin Panel**  
![Edited Comment](images/review-edit.png)  

---

### 3. Database
- MySQL database for storing comments, categories, and images.
- Works seamlessly with PHP backend via AJAX/JSON.

**Database Structure**  
![Database](images/database.png)  

**Database SQL Files:**
- `/sql/dump_empty.sql` – empty database structure.
- `/sql/database_example.sql` – database with example data.

---

## ⚡ Technologies Used
- **PHP** – backend logic for comments and admin panel.
- **JavaScript + AJAX/JSON** – dynamic interactions without page reload.
- **Bootstrap 5** – responsive layout and UI components.
- **MySQL** – database storage for comments and categories.
- **HTML/CSS** – structure and styling.

---

## 📁 File Structure
/comments-js-php  
│  
├─ index.html          # Public comments page  
├─ admin.html          # Admin panel  
├─ reviews.php         # AJAX logic for public comments  
├─ admin.php           # AJAX logic for admin panel  
├─ config.php          # Database configuration  
├─ css/  
│   ├─ bootstrap.min.css  
├─ js/  
│   ├─ admin.js        # JavaScript for admin panel  
│   ├─ index.js        # JavaScript for public  
│   ├─ bootstrap.bundle.min.js  
├─ images/             # Screenshots and uploaded images  
│   ├─ database.png  
│   ├─ reviews_empty.png  
│   ├─ reviews_example.png  
│   ├─ admin_empty.png  
│   ├─ admin_example.png  
│   ├─ admin_modal_edit.png  
│   ├─ review-new.png  
│   ├─ review-edit.png  
│   └─ review-corrected.png  
├─ sql/  
│   ├─ dump_empty.sql  
│   └─ database_example.sql  
└─ README.md  
