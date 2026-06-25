# BOOST SeedCo Nexus AI - Production-Ready Prototype

Welcome to the **BOOST SeedCo Nexus AI** digital agricultural platform prototype. This prototype was built to demonstrate an enterprise-grade digital ecosystem connecting farmers, warehouse operators, agronomists, and Seed Co executives.

---

## 📂 Project Structure

- `index.html` - The main, interactive Single Page Application (SPA).
- `styles.css` - Custom styles, glassmorphism layouts, simulated crop scanning line animations, and theme variables.
- `app.js` - Core client-side application logic (state management, routing, Leaflet mapping coordinates, Chart.js datasets, SMS/USSD phone logic, and Google Gemini API integration).
- `docs/` - A copy of system documentation accessible directly from the dashboard or in the local codebase folders.

---

## 🚀 How to Run the Prototype

Since Node.js and Python are not configured in this environment, this application was designed to have **zero dependencies**. It can be launched immediately:

1. Locate the directory `C:\Users\User\.gemini\antigravity\scratch\boost-seedco-nexus-ai`.
2. Double-click the **`index.html`** file, or right-click it and select **Open with...** followed by your preferred web browser (Google Chrome, Microsoft Edge, Firefox, or Safari).
3. The dashboard will load instantly!

---

## 🎯 Key Scenarios to Test

### 1. Toggle User Roles (Top Bar)
- **CEO**: Displays executive sales charts, crop demand breakdowns, operational alert logs, and regional yield projects.
- **Farmer**: Displays a gamified XP dashboard, customized farm check-lists, weather advice summaries, and quick-action widgets.

### 2. AI Crop Doctor Leaf Scanning
- Navigate to the **AI Crop Doctor** tab.
- Select one of the **Test Sample Crops** on the left panel (e.g., *Maize Streak Virus*, *Grey Leaf Spot*, *Fall Armyworm*, *Healthy Maize*).
- Click **Run Diagnosis Scan**. The image will display an animated green scan line.
- Once complete, you will receive a diagnostic report detailing confidence levels, chemical treatment, agronomic support steps, and recommended resistant Seed Co hybrids.

### 3. AI Seed Recommendation Engine
- Navigate to the **Seed Matcher AI** tab.
- Choose your region, soil textural class, rainfall, and farm size.
- Click **Calculate Hybrid Matches** to see a matched Seed Co variety accompanied by suitability charts.

### 4. Interactive GIS Map of Zimbabwe
- Navigate to the **GIS Intelligence** tab.
- An interactive map of Zimbabwe will load, showing coordinate markers for active farms, warehouses, disease outbreaks, and optimized logistics truck paths.
- Use the left checkbox filters to show or hide layers.

### 5. Climate Risk & What-If Scenario Simulator
- Navigate to the **Digital Twin Sim** tab.
- Slide the **Drought Risk** or **Flooding Risk** ranges. Watch the expected yield and simulated losses update in real-time across Zimbabwe's agricultural regions.

### 6. SMS & USSD Simulator
- Navigate to the **USSD / SMS Platform** tab.
- A functional mobile phone simulator will appear.
- Dial **`*143#`** and click **SEND / CALL** to trigger the interactive menu.
- Follow the prompt options to verify seed codes (type `SC98234` or try a random code to test counterfeit alerts) or view market prices.
- Toggle **Offline Mode** in the top header and notice how USSD inputs are automatically queued in SQLite local storage.

### 7. Google Gemini API Integration
- Click the **Settings (gear)** icon on the top header.
- If you have an active Gemini API key, paste it into the key configuration field and click **Save**.
- Go to the **Executive Co-Pilot** tab and chat with the AI model. If you do not have a key, the co-pilot will automatically fall back to local rule-based intelligence.
- Toggle **Voice Speech Output** to hear the co-pilot speak answers aloud using Web Speech Synthesis.
