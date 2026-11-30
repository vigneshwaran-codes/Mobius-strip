# Sitemap & Interactive Experience Map

Complete route, SEO endpoint, and interactive 3D feature map for the **Möbius Strip** Next.js + Three.js application.

## Site & Experience Hierarchy

```mermaid
flowchart TD
    Root["/ (Home · 3D Möbius Showcase)"] --> Stage["WebGL 3D Stage (MobiusScene.tsx)"]
    Root --> HUD["Holographic HUD & Dock (MobiusHologram.tsx)"]
    Root --> SEO["Metadata & Crawler Routes"]

    SEO --> XML["/sitemap.xml (app/sitemap.ts)"]
    SEO --> Robots["/robots.txt (app/robots.ts)"]
    SEO --> OG["/opengraph-image (app/opengraph-image.tsx)"]
    SEO --> Icon["/icon.svg (app/icon.svg)"]

    Stage --> Strip["Parametric Glass Möbius Manifold"]
    Stage --> Mat["Static 2048x2048 Frosted Blueprint Mat + Projection"]
    Stage --> Space["Black Space Dust & Ash Field"]

    HUD --> Views["Camera Views: Hero · Detail · Top · Tour"]
    HUD --> Motion["Playback: Play / Pause · Intro Reveal"]
    HUD --> Cut["Cut Tool: 3D Knife on Draft Line · Auto Cut · Restore"]
    HUD --> Options["Options Drawer: Layers & Geometry Sliders"]
```

---

## Public Routes & Metadata Endpoints

| Route | Source | Type | Purpose |
| :--- | :--- | :--- | :--- |
| `/` | `app/page.tsx` | Static Page | Interactive 3D Möbius hologram canvas & HUD |
| `/sitemap.xml` | `app/sitemap.ts` | MetadataRoute | XML sitemap indexing `/` and `/opengraph-image` |
| `/robots.txt` | `app/robots.ts` | MetadataRoute | Search crawler rules referencing `/sitemap.xml` |
| `/opengraph-image` | `app/opengraph-image.tsx` | ImageRoute | Dynamic `1200×630` social share preview image |
| `/icon.svg` | `app/icon.svg` | Static Asset | Vector app favicon |

---

## Interactive 3D Views & States (Client-Side)

| Control | Mode / View | Behavior |
| :--- | :--- | :--- |
| **Cut Strip** | `knife` / `auto` / `cut` | Arms the 3D Scissor tool on the `v = 0` dashed draft line, emits sparks, unfolds into a single `4π` double-span loop |
| **Play / Pause** | `autoRotate` | Starts or freezes orbital rotation, levitation, particle flow, and upward mat projection beams |
| **Intro** | `introNonce` | Replays the mat-to-strip 3D entrance assembly and camera glide |
| **Hero** | `view = 'hero'` | Responsive 3/4 establishing view framing strip and projection mat |
| **Detail** | `view = 'detail'` | Close-up macro inspection of the `180°` half-twist and glass X-lattice |
| **Top** | `view = 'top'` | Overhead plan view highlighting the unbroken `4π` single boundary |
| **Tour** | `view = 'tour'` | Autonomous multi-angle 3D showcase orbit |
| **Options** | `menuOpen` | Progressive-disclosure drawer for `Glass`, `Rulings`, `Boundary`, `Particles`, `Projection`, speed, width, density, and glow |
