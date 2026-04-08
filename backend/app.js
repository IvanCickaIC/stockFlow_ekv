const { createServer } = require("./src/server");

async function bootstrap() {
  const { app, config } = await createServer();
  // await require("./src/services/web-id-import.service").importFromWebId("26-11-9");

  app.listen(config.port, () => {
    console.log(`stockFlow backend listening on port ${config.port}`);
  });
}

bootstrap().catch((error) => {
  console.error("Failed to bootstrap application:", error);
  process.exit(1);
});
