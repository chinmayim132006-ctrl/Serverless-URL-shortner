# SnapLink — Serverless URL Shortener & Link Intelligence Platform

A cloud-native, serverless URL shortening and access-control web application built with a zero-server-management mindset, custom aliases, live Time-to-Live (TTL) expiration countdowns, click limits ("Burn After N Clicks"), password-protected redirection, pre-click safety previews, QR code generation, and device telemetry.

## Overview

**SnapLink** is a modern **Serverless URL Shortener** designed to convert long, unwieldy URLs into compact, shareable short links while offering granular security controls, automatic lifecycle expiration, and real-time click analytics. Built around **serverless computing**, **stateless execution**, **on-demand scalability**, and **low-latency routing**, it eliminates traditional server provisioning and manual infrastructure maintenance.

Crafted with a minimal, light-themed **macOS-inspired UI/UX**, SnapLink opens into an interactive ambient landing screen featuring a centered **SnapLink** brand mark surrounded by softly drifting URL and protocol chips (`HTTP 302`, `TTL`, `Passcode Gate`, and sample links). Clicking the SnapLink logo opens a structured, card-boxed workspace (**Shorten**, **Analytics**, and **Manage**) without long, cluttered scrolling.

## Problem Statement & Cloud Computing Relevance

Traditional URL shortening services often rely on always-on monolithic servers that waste compute during quiet periods and struggle during sudden spikes in traffic. **SnapLink** addresses the **Serverless URL Shortener** problem statement by demonstrating how a cloud-native application can:

- **Compress & Route URLs Statelessly:** Turn long destination links into short codes and redirect visitors smoothly to the original address.
- **Enforce Automated Lifecycle Policies (TTL & Click Caps):** Expire temporary or sensitive links automatically after a set time window or a fixed number of clicks.
- **Provide Zero-Trust Link Security:** Require a passcode before redirecting protected links and let visitors preview link details before clicking.
- **Capture Real-Time Telemetry:** Track total clicks, last-clicked timestamps, remaining time, and **Mobile vs. Desktop** visitor splits.

## High-Level System Architecture

```text
Client / User Browser
  - Ambient Landing Canvas (Drifting URL Chips + Clickable Brand Logo)
  - Dedicated Boxed Workspaces: [Shorten]   [Analytics]   [Manage]
  - "Peek Before You Click" Safety Inspector & Downloadable QR Modal
        |
        |  HTTPS Requests / Short Link Resolution & Actions
        v
Serverless Execution & Routing Layer
  - Stateless Serverless Functions / Cloud Container Runtime
  - URL Normalization, Custom Alias Validation & Collision Detection
  - Live TTL Expiration Check, Click-Limit Gate & Password Verification
  - User-Agent Device Classification (Mobile vs. Desktop)
        |
        |  Read / Write / Atomic Update (Clicks, Expiry, Click Caps, Metadata)
        v
Cloud Storage / State Layer
  - Persists shortCode, longUrl, clicks, mobileClicks, desktopClicks,
    createdAt, lastClicked, expiresAt, maxClicks, and password config
```

## Core Features

### 1. Serverless URL Shortening & Custom Aliases
- **Automatic URL Normalization:** Prepends `https://` automatically when omitted and validates URL structure.
- **Custom Aliases:** Supports custom short codes (such as `/my-resume` or `/hackathon-demo`) with format checks and duplicate collision prevention.
- **Instant Share & QR Modal:** Displays a **Short Link Ready** sheet with one-click copy, live TTL countdown, and a downloadable PNG QR code.

### 2. Time-to-Live (TTL) Link Expiration with Live Countdown
- Configure expiration at creation time: **Never**, **1 Minute** (great for live demos), **1 Hour**, **24 Hours**, or **7 Days**.
- Shows a live countdown (such as `59s remaining`) and blocks redirection with a **Link Expired** screen once time runs out.

### 3. Click Limits ("Burn After N Clicks")
- Limit a link to a maximum number of visits (such as `1 click`, `3 clicks`, `5 clicks`, `10 clicks`, or a custom number).
- Stops redirecting once the limit is reached and displays a **Click Limit Reached** screen to extra visitors.

### 4. Password-Protected Links
- Add an optional password when creating a short link.
- Visitors who open a locked link see a **Protected Link** unlock screen and must enter the right password before being redirected.

### 5. "Peek Before You Click" Link Preview Inspector
- Lets users inspect a short code *before* visiting it to avoid mystery links.
- Shows the target domain/URL preview, status badges (*Active*, *Locked*, *Expired*, *Limit Reached*), remaining clicks, and expiration status with **Open** and **Copy** actions.

### 6. Real-Time Click & Device Breakdown Analytics
- View **Total Clicks**, **Last Clicked** time, **Expiration / Limit Status**, and a **Mobile vs. Desktop** breakdown bar.

### 7. Centralized Link Management ("Manage" Workspace)
- Filter links by **All**, **Active**, **Locked**, or **Expired**.
- Copy short links, open QR codes, jump to analytics, or delete links from a clean card view.

## Tech Stack & Keywords

- **Cloud & Architecture:** `Cloud Computing`, `Serverless Architecture`, `Serverless Functions`, `Cloud-Native`, `Stateless Execution`, `Auto-Scaling`, `On-Demand Compute`, `URL Shortener`, `HTTP Redirection`, `Time-to-Live (TTL)`, `Click Limiting`, `Access Control`, `Click Analytics`, `Device Telemetry`, `Zero Server Management`
- **Frontend & UI/UX:** `HTML5`, `CSS3`, `JavaScript`, `TypeScript`, `React`, `macOS Light UI`, `Segmented Controls`, `Modal Sheets`, `QRCode.js`, `Responsive Design`
- **Deployment & Tooling:** `Git`, `GitHub`, `Cloud Deployment`, `Vercel`, `Google Cloud Run`

## Demo Walkthrough

1. **Ambient Entry Screen:** Open the app to see the centered **SnapLink** emblem surrounded by slowly drifting link and protocol pills, then click the **SnapLink** logo to enter the workspace.
2. **Create a Smart Short Link:** Paste a destination URL, set a custom alias, pick a **1 Minute** TTL, add a **Password**, and set a **Click Limit** (e.g., `1 click`).
3. **Test Access & Limits:** Open the short link in a new tab to test the **Protected Link** password screen, then open it again after the click cap is used to see the **Click Limit Reached** screen.
4. **Check Analytics & Manage:** Switch to **Analytics** to inspect click and device stats, and open **Manage** to filter, share, or delete links.

## Future Enhancements

- Custom branded short domains (e.g., `snap.ly/{code}`)
- Geographic visitor insights and click trend charts
- Bulk URL shortening and CSV export
- Automated link safety and phishing checks
