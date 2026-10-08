# THE STYLE - Best Online Store

A modern fashion e-commerce website built with **Next.js**, **Tailwind CSS**, and **Framer Motion**.

## Features

- **Responsive Design**: Works beautifully on mobile, tablet, and desktop.
- **Splash Screen**: Engaging animated splash screen using Framer Motion.
- **Product Listing**: Advanced filtering UI and product grids.
- **Product Detail Page**: Full-featured product view with image gallery, size/color selectors, and description tabs.
- **Cloudinary Integration**: Fully configured for optimized image delivery via Cloudinary (and Unsplash for demo placeholders).

## Tech Stack

- [Next.js 16](https://nextjs.org/) (App Router)
- [Tailwind CSS v4](https://tailwindcss.com/)
- [Framer Motion](https://www.framer.com/motion/) (Animations)
- [Lucide React](https://lucide.dev/) (Icons)
- TypeScript

## Getting Started

First, install dependencies:

```bash
npm install
```

Then, run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Cloudinary Configuration

Images are optimized using Next.js `next/image` component. The `next.config.ts` has been pre-configured to allow images from `res.cloudinary.com`.
To use your own Cloudinary images:
1. Upload images to your Cloudinary console.
2. Use the Cloudinary secure URL in the `src` attribute of the `Image` components.
3. For advanced Cloudinary video/image transformations, the `next-cloudinary` package is installed and ready to be used (e.g., `<CldImage />`).

## Project Structure

- `/src/app/page.tsx` - Homepage with Hero section and Summer's Best.
- `/src/app/products/page.tsx` - Products listing page with Sidebar filters.
- `/src/app/product/[id]/page.tsx` - Individual product detail page.
- `/src/components/Header.tsx` - Navigation Header.
- `/src/components/SplashScreen.tsx` - Initial loading animation.

## Customization

You can update the branding, colors, and layout directly in the Tailwind classes within each component. The dummy product data can be replaced with an API call to a CMS or database (like Shopify, Sanity, or Stripe).
