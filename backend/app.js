const { createServer } = require("./src/server");

async function bootstrap() {
  const { app, config } = await createServer();
  // await require("./src/services/web-id-import.service").importFromWebId("26-11-9");

  app.listen(config.port, "0.0.0.0", () => {
    console.log(`stockFlow backend listening on 0.0.0.0:${config.port}`);
  });
}

bootstrap().catch((error) => {
  console.error("Failed to bootstrap application:", error);
  process.exit(1);
});
