
const http = require("node:http");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { DatabaseSync } = require("node:sqlite");

// ----------------------------------
// DATABASE CONNECTION
// ----------------------------------

const dbPath = path.join(__dirname, "commissions.db");
const db = new DatabaseSync(dbPath);

db.exec("PRAGMA foreign_keys = ON;");

// ----------------------------------
// SERVER CONFIGURATION
// ----------------------------------

const PORT = process.env.PORT || 3000;
const projectRoot = path.resolve(__dirname, "..");
const pricingProgram = path.join(__dirname, "pricing-api");

function sendJson(res, status, data) {
    res.writeHead(status, {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
    });

    res.end(JSON.stringify(data));
}

function cleanText(value, maxLength = 2000) {
    if (typeof value !== "string") return "";
    return value.trim().slice(0, maxLength);
}

function isChecked(value) {
    return value === true || value === "yes";
}

// ----------------------------------
// READ REQUEST BODY
// ----------------------------------

function readBody(req) {
    return new Promise((resolve, reject) => {
        let body = "";

        req.on("data", chunk => {
            body += chunk;

            if (body.length > 1024 * 1024) {
                reject(new Error("Request is too large."));
                req.destroy();
            }
        });

        req.on("end", () => {
            try {
                resolve(JSON.parse(body));
            } catch {
                reject(new Error("Invalid JSON request."));
            }
        });

        req.on("error", reject);
    });
}

// ----------------------------------
// COBOL PRICING
// ----------------------------------

function calculatePrice(data) {
    const usageType = cleanText(data.usageType, 40).toLowerCase();

    const options = {
        accessories: isChecked(data.detailedAccessories),
        background: isChecked(data.complexBackground),
        commercial:
            isChecked(data.commercialUsage) ||
            usageType === "commercial",
        rush: isChecked(data.rushOrder)
    };

    const input = [
        data.commissionType,
        String(data.characterCount),
        options.accessories ? "yes" : "no",
        options.background ? "yes" : "no",
        options.commercial ? "yes" : "no",
        options.rush ? "yes" : "no"
    ].join("\n") + "\n";

    const result = spawnSync(pricingProgram, [], {
        input,
        encoding: "utf8",
        cwd: projectRoot,
        timeout: 5000
    });

    if (result.error) {
        throw new Error("Could not run COBOL pricing program.");
    }

    if (result.status !== 0) {
        throw new Error("COBOL pricing program failed.");
    }

    const output = result.stdout.trim();

    const match = output.match(
        /^OK\|(\d+(?:\.\d{2}))\|(\d+(?:\.\d{2}))\|(\d+(?:\.\d{2}))$/
    );

    if (!match) {
        throw new Error("Invalid response from COBOL.");
    }

    return {
        basePrice: Number(match[1]),
        addonTotal: Number(match[2]),
        finalTotal: Number(match[3]),
        options
    };
}

// ----------------------------------
// SAVE COMMISSION REQUEST
// ----------------------------------

function saveCommission(data, pricing) {
    db.exec("BEGIN IMMEDIATE");

    try {
        const statement = db.prepare(`
            INSERT INTO commission_requests (
                username,
                email,
                commission_type,
                character_count,
                pose,
                colors,
                details,
                usage_type,
                instructions,
                reference_link,
                other_request,
                base_price,
                addon_total,
                final_total,
                status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const result = statement.run(
            data.username,
            data.email,
            data.commissionType,
            data.characterCount,
            data.pose,
            data.colors,
            data.details,
            data.usageType,
            data.instructions,
            data.referenceLink,
            data.otherRequest,
            pricing.basePrice,
            pricing.addonTotal,
            pricing.finalTotal,
            "pending"
        );

        const requestId = Number(result.lastInsertRowid);

        const addonStatement = db.prepare(`
            INSERT INTO commission_addons (
                request_id,
                addon_name,
                addon_price
            )
            VALUES (?, ?, ?)
        `);

        const extraCharacters = (data.characterCount - 1) * 15;

        if (extraCharacters > 0) {
            addonStatement.run(
                requestId,
                `Additional characters (${data.characterCount - 1})`,
                extraCharacters
            );
        }

        if (pricing.options.accessories) {
            addonStatement.run(requestId, "Detailed accessories", 10);
        }

        if (pricing.options.background) {
            addonStatement.run(requestId, "Complex background", 20);
        }

        if (pricing.options.commercial) {
            addonStatement.run(requestId, "Commercial usage", 30);
        }

        if (pricing.options.rush) {
            addonStatement.run(requestId, "Rush order", 25);
        }

        db.exec("COMMIT");

        return requestId;

    } catch (error) {
        db.exec("ROLLBACK");
        throw error;
    }
}

// ----------------------------------
// HTTP SERVER
// ----------------------------------

const server = http.createServer(async (req, res) => {

    if (req.method === "OPTIONS") {
        res.writeHead(204, {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type"
        });

        return res.end();
    }

    if (req.method === "GET" && req.url === "/api/health") {
        return sendJson(res, 200, {
            success: true,
            message: "Hillarymhyles COBOL backend is running."
        });
    }

    if (req.method !== "POST" || req.url !== "/api/commissions") {
        return sendJson(res, 404, {
            success: false,
            message: "API route not found."
        });
    }

    try {
        const body = await readBody(req);

        const data = {
            username: cleanText(body.username, 100),
            email: cleanText(body.email, 254),
            commissionType: cleanText(body.commissionType, 20).toLowerCase(),
            characterCount: Number(body.characterCount ?? 1),
            pose: cleanText(body.pose),
            colors: cleanText(body.colors),
            details: cleanText(body.details),
            usageType: cleanText(body.usageType, 40),
            instructions: cleanText(body.instructions),
            referenceLink: cleanText(body.referenceLink, 1000),
            otherRequest: cleanText(body.otherRequest)
        };

        if (!data.username || !data.email) {
            return sendJson(res, 400, {
                success: false,
                message: "Username and email are required."
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
            return sendJson(res, 400, {
                success: false,
                message: "Please enter a valid email address."
            });
        }

        if (!["bust", "halfbody", "fullbody"].includes(data.commissionType)) {
            return sendJson(res, 400, {
                success: false,
                message: "Invalid commission type."
            });
        }

        if (
            !Number.isInteger(data.characterCount) ||
            data.characterCount < 1 ||
            data.characterCount > 3
        ) {
            return sendJson(res, 400, {
                success: false,
                message: "Character count must be between 1 and 3."
            });
        }

        const pricing = calculatePrice(body);
        const requestId = saveCommission(data, pricing);

        return sendJson(res, 201, {
            success: true,
            message: "Commission request saved successfully!",
            requestId,
            pricing: {
                basePrice: pricing.basePrice,
                addonTotal: pricing.addonTotal,
                finalTotal: pricing.finalTotal
            },
            status: "pending"
        });

    } catch (error) {
        console.error("Commission error:", error.message);

        return sendJson(res, 500, {
            success: false,
            message: "Unable to process commission request."
        });
    }
});

// ----------------------------------
// START SERVER
// ----------------------------------

server.listen(PORT, "0.0.0.0", () => {
    console.log("--------------------------------");
    console.log(" HILLARYMHYLES WEBI BACKEND");
    console.log("--------------------------------");
    console.log(`Server running on port ${PORT}`);
    console.log("SQLite database connected.");
    console.log("COBOL pricing engine ready.");
});
