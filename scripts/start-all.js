const { spawn } = require("node:child_process");
const fs = require("node:fs");
const { parseEnv } = require("node:util");
const path = require("node:path");

const rootDir = path.resolve(__dirname, "..");

function run(command, args, cwd = rootDir) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      stdio: "inherit",
      shell: true,
    });

    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(
          new Error(`${command} ${args.join(" ")} exited with code ${code}`),
        );
      }
    });
  });
}

// Migrations only run on their own when the database is on this machine. A
// hosted one is migrated on purpose, with `npm run db:setup`.
function hasLocalDatabase() {
  try {
    const env = parseEnv(
      fs.readFileSync(path.join(rootDir, "backend", ".env"), "utf8"),
    );
    const { hostname } = new URL(process.env.DIRECT_URL ?? env.DIRECT_URL);
    return ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
  } catch {
    return false;
  }
}

// `shell: true` puts a shell in between, so on Windows the whole tree has to go.
function stop(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  if (process.platform === "win32") {
    spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
      stdio: "ignore",
    });
  } else {
    child.kill("SIGTERM");
  }
}

(async () => {
  console.log("[db] Generating Prisma client...");
  try {
    await run(
      "npm",
      ["--prefix", "backend", "run", "prisma:generate"],
      rootDir,
    );
    if (hasLocalDatabase()) {
      console.log("[db] Applying Prisma migrations to PostgreSQL...");
      await run(
        "npm",
        ["--prefix", "backend", "run", "prisma:deploy"],
        rootDir,
      );
    } else {
      console.log(
        "[db] Hosted database: migrations skipped. Run `npm run db:setup` to apply them.",
      );
    }
  } catch (error) {
    console.error("Database setup failed:", error.message);
    process.exit(1);
  }

  console.log("[backend] Starting backend...");
  const backend = spawn("npm", ["--prefix", "backend", "run", "dev"], {
    cwd: rootDir,
    stdio: "inherit",
    shell: true,
  });

  console.log("[frontend] Starting Expo app...");
  const frontend = spawn("npm", ["run", "start"], {
    cwd: rootDir,
    stdio: "inherit",
    shell: true,
  });

  // When one stops, stop the other and exit with the first one's code.
  const children = [backend, frontend];
  let running = children.length;
  for (const child of children) {
    child.on("exit", (code) => {
      running--;
      process.exitCode ??= code ?? 1;
      if (running === 0) process.exit();
      children.forEach(stop);
    });
  }
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => {
      process.exitCode ??= 0;
      children.forEach(stop);
    });
  }
})();
