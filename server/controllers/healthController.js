// Simple check that the API is up and running
export const getHealth = (req, res) => {
  res.status(200).json({
    success: true,
    message: "ScamSense API is running",
    timestamp: new Date().toISOString(),
  });
};
