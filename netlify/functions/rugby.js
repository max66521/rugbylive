exports.handler = async (event) => {
  const API_KEY = process.env.RUGBYAPI_KEY;

  if (!API_KEY) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Clé API manquante" })
    };
  }

  const params = event.queryStringParameters || {};
  const type = params.type || "fixtures";

  const endpoints = {
    fixtures: "fixtures",
    results: "results",
    competitions: "competitions"
  };

  if (!endpoints[type]) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "Type invalide" })
    };
  }

  const query = new URLSearchParams();

  if (params.competition) query.set("competition", params.competition);
  if (params.days) query.set("days", params.days);
  if (params.since) query.set("since", params.since);

  const url = `https://api.rugbyapi.com/v1/${endpoints[type]}${query.toString() ? "?" + query.toString() : ""}`;

  try {
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        Accept: "application/json"
      }
    });

    const data = await response.text();

    return {
      statusCode: response.status,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*"
      },
      body: data
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Erreur API" })
    };
  }
};
