import "reflect-metadata";
import { Module, Type, Provider } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { database } from "./shared/store";
import { AController, BController, CController } from "./connect/sources";
import { AdapterA, AdapterB, AdapterC } from "./connect/adapters";
import {
  AcademicRepository,
  CatalogController,
  CatalogService,
} from "./connect/catalog";
import {
  BenefitRepository,
  BenefitsController,
  BenefitService,
} from "./benefits/service";
import { UniConnectAdapter } from "./benefits/adapter";

export async function launch(base = 3100, dir = "data", url?: string) {
  const store = await database(url, dir);
  const apps: NestExpressApplication[] = [];
  let closed = false;
  async function close() {
    if (closed) return;
    closed = true;
    await Promise.all(
      apps
        .splice(0)
        .reverse()
        .map((a) => a.close()),
    );
    await store.close();
  }
  const link = (n: number) => "http://127.0.0.1:" + (base + n);
  async function serve(
    n: number,
    controller: Type,
    providers: Provider[] = [],
  ) {
    @Module({ controllers: [controller], providers })
    class App {}
    const app = await NestFactory.create<NestExpressApplication>(App, {
      logger: false,
      abortOnError: false,
    });
    apps.push(app);
    if (providers.length)
      app.useStaticAssets(
        resolve(
          __dirname,
          __filename.endsWith(".cjs") ? "public" : "../public",
        ),
      );
    await app.listen(base + n, "127.0.0.1");
  }
  try {
    await serve(1, AController);
    await serve(3, BController);
    await serve(4, CController);
    const catalog = new CatalogService(
      [
        new AdapterA(link(1) + "/api/students"),
        new AdapterB(link(3) + "/api/identity"),
        new AdapterC(link(4) + "/api/alumnos"),
      ],
      new AcademicRepository(store),
    );
    await catalog.sync();
    await serve(2, CatalogController, [
      { provide: CatalogService, useValue: catalog },
    ]);
    const benefits = new BenefitService(
      new BenefitRepository(store),
      new UniConnectAdapter(link(2)),
    );
    await serve(5, BenefitsController, [
      { provide: BenefitService, useValue: benefits },
    ]);
    return close;
  } catch (error) {
    await close();
    throw error;
  }
}
if (require.main === module) {
  if (existsSync(".env")) process.loadEnvFile();
  launch(3100, "data", process.env.DATABASE_URL)
    .then((close) => {
      console.log(
        "UniBenefits  http://127.0.0.1:3105\nUniConnect  http://127.0.0.1:3102\nA 3101 · B 3103 · C 3104 · " +
          (process.env.DATABASE_URL ? "PostgreSQL" : "SQLite") +
          " · Ctrl+C para detener",
      );
      for (const sig of ["SIGINT", "SIGTERM"] as const)
        process.once(sig, async () => {
          await close();
          process.exit();
        });
    })
    .catch((e) => {
      console.error(
        "No se pudo iniciar. Revisá puertos y configuración de base de datos.",
        e.code ?? e.message,
      );
      process.exitCode = 1;
    });
}
