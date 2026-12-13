
const API_BASE_URL = "https://ideal-fishstick-5gx6j69wxxgwc75p5-3000.app.github.dev";

/* ========================================
   1. COMMISSION SETTINGS
======================================== */

const COMMISSION_TYPE = "bust";
const COMMISSION_NAME = "Bust";
const BASE_PRICE = 30;
const CHARACTER_PRICE = 15;
const MAX_CHARACTERS = 2;

let characterCount = 0;

const form = document.getElementById("commissionForm");
const paymentInput = document.getElementById("paymentAmount");


/* ========================================
   2. CURRENCY FORMAT
======================================== */

function formatUSD(amount) {
    return Number(amount).toLocaleString("en-US", {
        style: "currency",
        currency: "USD"
    });
}


/* ========================================
   3. CHARACTER QUANTITY
======================================== */

document.getElementById("minusCharacter")
    .addEventListener("click", () => {
        if (characterCount > 0) {
            characterCount--;
        }

        updateCharacterCount();
    });

document.getElementById("plusCharacter")
    .addEventListener("click", () => {
        if (characterCount < MAX_CHARACTERS) {
            characterCount++;
        }

        updateCharacterCount();
    });

function updateCharacterCount() {
    document.getElementById("characterCount").textContent =
        characterCount;

    calculateTotal();
}


/* ========================================
   4. ADD-ON HELPERS
======================================== */

function isAddonChecked(addonName) {
    return Array.from(
        document.querySelectorAll(".addon-checkbox:checked")
    ).some(addon =>
        addon.dataset.name.trim().toLowerCase() ===
        addonName.trim().toLowerCase()
    );
}


/* ========================================
   5. PRICE CALCULATOR
======================================== */

function calculateTotal() {
    let addonTotal = characterCount * CHARACTER_PRICE;

    const selectedAddons = [];

    document.querySelectorAll(".addon-checkbox:checked")
        .forEach(addon => {
            const price = Number(addon.value);

            addonTotal += price;

            selectedAddons.push({
                name: addon.dataset.name,
                price
            });
        });

    if (characterCount > 0) {
        selectedAddons.push({
            name: `Additional Characters (${characterCount})`,
            price: characterCount * CHARACTER_PRICE
        });
    }

    const finalTotal = BASE_PRICE + addonTotal;

    document.getElementById("summaryBase").textContent =
        formatUSD(BASE_PRICE);

    document.getElementById("addonTotal").textContent =
        formatUSD(addonTotal);

    document.getElementById("finalTotal").textContent =
        formatUSD(finalTotal);

    paymentInput.min = finalTotal.toFixed(2);

    const previousTotal = Number(
        paymentInput.dataset.total || BASE_PRICE
    );

    const currentPayment = Number(paymentInput.value);

    if (
        !paymentInput.value ||
        currentPayment === previousTotal ||
        currentPayment < finalTotal
    ) {
        paymentInput.value = finalTotal.toFixed(2);
    }

    paymentInput.dataset.total = finalTotal.toFixed(2);

    return {
        basePrice: BASE_PRICE,
        addons: selectedAddons,
        addonTotal,
        finalTotal
    };
}


/* ========================================
   6. ADD-ON EVENTS
======================================== */

document.querySelectorAll(".addon-checkbox")
    .forEach(addon => {
        addon.addEventListener("change", calculateTotal);
    });


/* ========================================
   7. PAYMENT VALIDATION
======================================== */

paymentInput.addEventListener("input", () => {
    const total = calculateTotal().finalTotal;
    const payment = Number(paymentInput.value);

    if (
        paymentInput.value === "" ||
        !Number.isFinite(payment) ||
        payment < total
    ) {
        paymentInput.setCustomValidity(
            `Payment must be at least ${formatUSD(total)}.`
        );
    } else {
        paymentInput.setCustomValidity("");
    }
});


/* ========================================
   8. COMMERCIAL USAGE
======================================== */

const usageSelect = document.getElementById("usage");

const commercialAddon = document.querySelector(
    '.addon-checkbox[data-name="Commercial Usage"]'
);

usageSelect.addEventListener("change", () => {
    if (commercialAddon) {
        commercialAddon.checked =
            usageSelect.value === "Commercial Use";
    }

    calculateTotal();
});


/* ========================================
   9. SUBMIT COMMISSION TO BACKEND
======================================== */

form.addEventListener("submit", async function(event) {
    event.preventDefault();

    if (!form.reportValidity()) {
        return;
    }

    const referenceFile =
        document.getElementById("characterReference").files[0];

    if (!referenceFile) {
        alert("Please upload your character reference.");
        return;
    }

    const prices = calculateTotal();
    const payment = Number(paymentInput.value);

    if (
        !Number.isFinite(payment) ||
        payment < prices.finalTotal
    ) {
        paymentInput.setCustomValidity(
            `Please enter at least ${formatUSD(prices.finalTotal)}.`
        );

        paymentInput.reportValidity();
        return;
    }

    paymentInput.setCustomValidity("");

    /* Customer information */

    const customer = {
        username: document.getElementById("username").value.trim(),
        email: document.getElementById("email").value.trim(),

        commissionType: COMMISSION_NAME,

        pose: document.getElementById("pose").value.trim(),
        colors: document.getElementById("colors").value.trim(),
        details: document.getElementById("details").value.trim(),

        usage: usageSelect.value,

        instructions:
            document.getElementById("instructions").value.trim(),

        referenceLink:
            document.getElementById("referenceLink").value.trim(),

        otherRequest:
            document.getElementById("otherRequest").value.trim(),

        referenceFileName: referenceFile.name,
        referenceFileType: referenceFile.type,

        // First character is included in the base price.
        characterCount: characterCount + 1,

        addons: prices.addons,
        basePrice: prices.basePrice,
        addonTotal: prices.addonTotal,
        finalTotal: prices.finalTotal,
        paymentAmount: payment
    };


    /* Data sent to the COBOL backend */

    const requestData = {
        username: customer.username,
        email: customer.email,

        commissionType: COMMISSION_TYPE,
        characterCount: customer.characterCount,

        detailedAccessories:
            isAddonChecked("Detailed Accessories"),

        complexBackground:
            isAddonChecked("Complex Background"),

        commercialUsage:
            isAddonChecked("Commercial Usage"),

        rushOrder:
            isAddonChecked("Rush Order"),

        pose: customer.pose,
        colors: customer.colors,
        details: customer.details,

        usageType: customer.usage,
        instructions: customer.instructions,

        referenceLink: customer.referenceLink,
        otherRequest: customer.otherRequest
    };


    /* Prevent repeated submissions */

    const submitButton = form.querySelector(
        'button[type="submit"], input[type="submit"]'
    );

    if (submitButton) {
        submitButton.disabled = true;
    }

    try {
        const response = await fetch(
            `${API_BASE_URL}/api/commissions`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(requestData)
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Unable to submit commission."
            );
        }


        /* Use the backend's calculated prices */

        customer.requestId = result.requestId;
        customer.status = result.status;

        customer.basePrice = result.pricing.basePrice;
        customer.addonTotal = result.pricing.addonTotal;
        customer.finalTotal = result.pricing.finalTotal;


        /* Save order for checkout page */

        sessionStorage.setItem(
            "commissionRequest",
            JSON.stringify(customer)
        );

        alert(
            `Commission request submitted successfully!\n\n` +
            `Request ID: ${result.requestId}\n` +
            `Total: ${formatUSD(result.pricing.finalTotal)}`
        );

        window.location.href = "checkout.html";

    } catch (error) {
        console.error("Submission error:", error);

        alert(
            "Unable to submit your commission.\n\n" +
            error.message
        );

    } finally {
        if (submitButton) {
            submitButton.disabled = false;
        }
    }
});


/* ========================================
   10. CANCEL BUTTON
======================================== */

document.getElementById("cancelButton")
    .addEventListener("click", () => {
        if (window.history.length > 1) {
            window.history.back();
        } else {
            window.location.href = "hillarymhylesWebi.html";
        }
    });


/* ========================================
   11. INITIAL CALCULATION
======================================== */

paymentInput.dataset.total = BASE_PRICE.toFixed(2);

calculateTotal();
