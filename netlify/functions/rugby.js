
exports.handler = async (event) => {
  const API_KEY = process.env.RUGBYAPI_KEY;

  if (!API_KEY) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Clé API manquante" })
    };
  }

  const type = event.queryStringParameters?.type || "fixtures";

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

  try {
    const response = await fetch(
      `https://api.rugbyapi.com/v1/${endpoints[type]}`,
      {
        headers: {
          Authorization: `Bearer ${API_KEY}`,
          Accept: "application/json"
        }
      }
    );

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
