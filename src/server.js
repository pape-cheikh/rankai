require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { scrapeAIOverview, scrapePage } = require("./services/scraper");

const app = express();
const PORT = process.env.PORT || 3000;

// ========================================
// MIDDLEWARE
// ========================================
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ========================================
// ROUTES
// ========================================

// Route de test - Page d'accueil
app.get("/", (req, res) => {
  res.json({
    message: "🚀 RankAI API is running!",
    status: "ok",
    version: "1.0.0",
    endpoints: {
      analyze: "POST /api/analyze",
      health: "GET /api/health",
    },
  });
});

// Route de santé
app.get("/api/health", (req, res) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
  });
});

// Route principale d'analyse AI Overview
app.post("/api/analyze", async (req, res) => {
  try {
    const { keyword } = req.body;

    // Validation
    if (!keyword) {
      return res.status(400).json({
        error: "Keyword is required",
        example: { keyword: "meilleur CRM 2026" },
      });
    }

    console.log(`\n📊 ===================================`);
    console.log(`📊 Analyse demandée pour: "${keyword}"`);
    console.log(`📊 ===================================\n`);

    // 1. Scrape l'AI Overview de Google
    console.log("🔍 Étape 1/3 : Scraping Google AI Overview...");
    const aiOverviewData = await scrapeAIOverview(keyword);

    // 2. Si des citations trouvées, scrape les pages sources
    let competitorAnalysis = [];
    if (
      aiOverviewData.hasAIOverview &&
      aiOverviewData.citations &&
      aiOverviewData.citations.length > 0
    ) {
      console.log(
        `\n📖 Étape 2/3 : Analyse de ${aiOverviewData.citations.length} sources citées...`
      );

      // Analyse max 3 sources pour ne pas être trop long
      const citationsToAnalyze = aiOverviewData.citations.slice(0, 3);

      for (let i = 0; i < citationsToAnalyze.length; i++) {
        const citation = citationsToAnalyze[i];
        try {
          console.log(
            `   📄 [${i + 1}/${citationsToAnalyze.length}] Analyse de: ${
              citation.url
            }`
          );
          const pageData = await scrapePage(citation.url);
          competitorAnalysis.push({
            url: citation.url,
            citationText: citation.text,
            ...pageData,
          });
        } catch (err) {
          console.error(`   ❌ Erreur scraping ${citation.url}:`, err.message);
          competitorAnalysis.push({
            url: citation.url,
            citationText: citation.text,
            error: err.message,
          });
        }
      }
    } else {
      console.log("\n⚠️  Pas d'AI Overview trouvé pour ce mot-clé");
    }

    console.log("\n✅ Étape 3/3 : Analyse terminée !");
    console.log(`📊 ===================================\n`);

    // 3. Retourne les résultats
    res.json({
      success: true,
      keyword: keyword,
      aiOverview: aiOverviewData,
      competitorAnalysis: competitorAnalysis,
      summary: {
        hasAIOverview: aiOverviewData.hasAIOverview,
        citationsFound: aiOverviewData.citations
          ? aiOverviewData.citations.length
          : 0,
        competitorsAnalyzed: competitorAnalysis.length,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("\n❌ ERREUR GLOBALE:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      message: error.message,
      timestamp: new Date().toISOString(),
    });
  }
});

// Route 404 - Toutes les autres routes
app.use((req, res) => {
  res.status(404).json({
    error: "Route not found",
    availableEndpoints: {
      home: "GET /",
      health: "GET /api/health",
      analyze: "POST /api/analyze",
    },
  });
});

// ========================================
// DÉMARRAGE DU SERVEUR
// ========================================
app.listen(PORT, () => {
  console.log("\n🎉 ===================================");
  console.log("🎉  RankAI Server Started!");
  console.log("🎉 ===================================");
  console.log(`✅  Server running on: http://localhost:${PORT}`);
  console.log(`📊  Environment: ${process.env.NODE_ENV || "development"}`);
  console.log(`⏰  Started at: ${new Date().toLocaleString("fr-FR")}`);
  console.log("🎉 ===================================\n");
  console.log("📋  Available endpoints:");
  console.log(`   - GET  http://localhost:${PORT}/`);
  console.log(`   - GET  http://localhost:${PORT}/api/health`);
  console.log(`   - POST http://localhost:${PORT}/api/analyze`);
  console.log("\n💡  Ready to analyze AI Overviews!\n");
});

// Gestion propre de l'arrêt du serveur
process.on("SIGINT", () => {
  console.log("\n\n👋 Arrêt du serveur...");
  process.exit(0);
});

process.on("SIGTERM", () => {
  console.log("\n\n👋 Arrêt du serveur...");
  process.exit(0);
});
