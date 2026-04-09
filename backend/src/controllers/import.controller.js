const { importFromWebId } = require("../services/web-id-import.service");
const { validateWebId } = require("../validators/import.validator");

async function importByWebId(req, res) {
  const validation = validateWebId(req.params.webId);
  if (!validation.valid) {
    res.status(400).json({ message: validation.message });
    return;
  }

  try {
    const result = await importFromWebId(validation.value);
    res.status(201).json(result);
  } catch (error) {
    if (error.code === "WEB_ID_ALREADY_EXISTS") {
      res.status(409).json({ message: error.message });
      return;
    }

    res.status(502).json({
      message: "Failed to import from Web-ID",
      details: error.message
    });
  }
}

module.exports = {
  importByWebId
};
