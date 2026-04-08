const { createServer } = require("./src/server");

async function bootstrap() {
  const { app, config } = await createServer();

  app.listen(config.port, () => {
    console.log(`stockFlow backend listening on port ${config.port}`);
  });
}

bootstrap().catch((error) => {
  console.error("Failed to bootstrap application:", error);
  process.exit(1);
});
