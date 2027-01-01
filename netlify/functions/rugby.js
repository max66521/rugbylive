
exports.handler = async (event) => {
  const API_KEY = process.env.RUGBYAPI_KEY;

  const reponse = (statusCode, data, cache = false, duree = 1800) => {
    const headers = {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": cache
        ? "public, max-age=60"
        : "no-store"
    };

    if (cache && statusCode === 200) {
      headers["Netlify-CDN-Cache-Control"] =
        `public, durable, max-age=${duree}, stale-while-revalidate=300`;
    }

    return {
      statusCode,
      headers,
      body: JSON.stringify(data)
    };
  };

  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
      },
      body: ""
    };
  }

  if (!API_KEY) {
    return reponse(500, {
      error: "Clé API manquante"
    });
  }

  const params = event.queryStringParameters || {};
  const type = params.type || "fixtures";

  const competitions = {
    top14: "cp_1ACRS3C",
    prod2: "cp_1KQ4HZ9"
  };

  async function appelerAPI(endpoint) {
    const response = await fetch(
      `https://api.rugbyapi.com/v1/${endpoint}`,
      {
        headers: {
          Authorization: `Bearer ${API_KEY}`,
          Accept: "application/json"
        }
      }
    );

    const texte = await response.text();

    if (!response.ok) {
      throw new Error(`RugbyAPI : ${response.status} ${texte}`);
    }

    return JSON.parse(texte);
  }

  try {
    // CLASSEMENTS AUTOMATIQUES
    if (type === "standings") {
      const competition = params.competition;

      if (!Object.values(competitions).includes(competition)) {
        return reponse(400, {
          error: "Compétition invalide"
        });
      }

      // Recherche des saisons
      const saisons = await appelerAPI(
        `competitions/${competition}/seasons`
      );

      const liste = Array.isArray(saisons.data)
        ? saisons.data
        : Array.isArray(saisons)
          ? saisons
          : [];

      if (!liste.length) {
        return reponse(404, {
          error: "Aucune saison trouvée"
        });
      }

      // Priorité à la saison actuelle
      const saison =
        liste.find(s => s.current === true) || liste[0];

      const saisonId =
        saison.id ||
        saison.season?.id ||
        saison.season_id;

      if (!saisonId) {
        return reponse(502, {
          error: "Identifiant de saison introuvable",
          saison
        });
      }

      // Récupération du classement
      const classement = await appelerAPI(
        `seasons/${saisonId}/standings`
      );

      return reponse(200, {
        competition,
        season: saison,
        data: classement.data || classement,
        updated_at: new Date().toISOString()
      }, true, 21600);
    }

    // CALENDRIERS ET RÉSULTATS
    const endpoints = {
      fixtures: "fixtures",
      results: "results",
      competitions: "competitions"
    };

    if (!endpoints[type]) {
      return reponse(400, {
        error: "Type invalide"
      });
    }

    const query = new URLSearchParams();

    if (params.competition) {
      query.set("competition", params.competition);
    }

    if (params.days) {
      query.set("days", params.days);
    }

    if (params.since) {
      query.set("since", params.since);
    }

    const suffix = query.toString()
      ? "?" + query.toString()
      : "";

    const data = await appelerAPI(
      `${endpoints[type]}${suffix}`
    );

    return reponse(200, data, true, 1800);

  } catch (error) {
    console.error("Erreur RugbyAPI :", error);

    return reponse(502, {
      error: "Erreur API",
      details: error.message
    });
  }
};
