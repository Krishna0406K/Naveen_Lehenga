# Naveen Lehengas - Backend Architecture & Documentation

This document outlines the current backend implementation, mock services, and the roadmap for migrating to a full production-ready backend.

## 1. Current Architecture (Demo Mode)

The current application is built using **Next.js (App Router)**. To facilitate a smooth frontend demo without requiring a database, several backend features are currently mocked or simulated using local storage and API route intercepts.

### Data Storage
- **Admin Context & Local Storage:** Products, Orders, and Customers are currently stored in the browser's `localStorage` (`admin_products`, `admin_orders`, `admin_customers`).
- **Cloudinary Integration:** Product images are fetched dynamically from a Cloudinary bucket via the `/api/media` Next.js route.

### WhatsApp Order API (Simulated)
When a customer places an order, the frontend makes a POST request to our internal API route:
- **Endpoint:** `POST /api/send-whatsapp`
- **Behavior:** It intercepts the order details and prints them to the server terminal (where `npm run dev` is running) instead of actually sending a WhatsApp message.
- **Why:** Silent background WhatsApp messaging requires a paid API (like Twilio or Meta Cloud API), which is not configured for this demo environment.

---

## 2. Production Backend Migration Guide

When you are ready to launch this application to real customers, a backend developer will need to implement the following changes:

### A. Database Setup (MongoDB / PostgreSQL)
1. Replace `AdminContext.tsx` with real database calls.
2. Create schemas/models for:
   - `Products` (Name, Category, Price, MRP, Images)
   - `Orders` (Customer Info, Cart Items, Total, Status)
   - `Customers` (Name, Phone, Address, Order History)
3. Connect Next.js API routes (e.g., `/api/products`, `/api/orders`) to the database.

### B. Authentication
1. Replace the mock OTP system in `AuthContext.tsx` with a real SMS authentication provider (e.g., Firebase Auth, Twilio Verify, or AWS Cognito).

### C. Live WhatsApp Integration
To actually send the order details silently to the owner's WhatsApp number (`+91 80057 19979`):
1. Create an account with a WhatsApp API provider (e.g., **Twilio**, **Interakt**, or **Meta WhatsApp Business API**).
2. Open `src/app/api/send-whatsapp/route.ts`.
3. Replace the `console.log` statements with an actual HTTP POST request to your provider's API using your secret API keys.

### D. Image Hosting
1. The app is currently configured to read from a specific Cloudinary folder. 
2. The Admin Panel "Add Product" functionality currently uses local Object URLs for previews. In production, the backend must accept the uploaded image files (Multipart Form Data) and upload them directly to your Cloudinary or AWS S3 bucket before saving the image URL to the database.

## 3. Running the Current Environment

To run the current simulated backend and frontend:

```bash
npm install
npm run dev
```

Monitor your terminal console. When an order is placed on the frontend, you will see the simulated WhatsApp message payload printed directly in your terminal logs.
