# Umarket Store (P1000 Capstone, Project 1: E-Commerce Shopping Website)

A responsive storefront built with semantic HTML5, custom CSS3, Bootstrap 5 and vanilla JavaScript. Products, images, prices and ratings come live from the public [DummyJSON](https://dummyjson.com/docs/products) API.

**Live site:** _add your GitHub Pages / Netlify / Vercel link here_
**Screenshots:** _add screenshots of the homepage, product modal, cart and checkout here_

## Features
- Homepage with promotional banner, animated hero, category marquee, navigation and footer
- Products fetched from the API: image, name, description, price and rating
- Live search (debounced) and category filtering
- Product details modal with image gallery, stock status and reviews
- Cart: add, remove, change quantities, subtotal, shipping and total
- Validated checkout form with simulated order confirmation (no real payment, no card data)
- Loading skeletons, empty-cart, no-results and network-error states with retry
- Bonus: cart persistence (localStorage), wishlist, sorting, pagination

## Technologies
HTML5, CSS3, Bootstrap 5.3 (CDN), JavaScript (ES2020, fetch API), DummyJSON API

## Setup
1. Download or clone the repository.
2. Open `index.html` in a browser (needs an internet connection for the API and Bootstrap CDN).
3. Optional: serve locally with `npx serve` or the VS Code Live Server extension.

## Project structure
```
index.html
css/style.css
js/app.js
README.md
```

## Deploy
- **GitHub Pages:** push to GitHub, then Settings, Pages, deploy from the `main` branch root.
- **Netlify / Vercel:** import the repository; no build step or output folder is needed.
