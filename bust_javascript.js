
/* ========================================
   1. COMMISSION SETTINGS
======================================== */

const BASE_PRICE = 50;
const CHARACTER_PRICE = 15;
const MAX_CHARACTERS = 3;

let characterCount = 0;

const form = document.getElementById("commissionForm");
const paymentInput = document.getElementById("paymentAmount");


/* ========================================
   2. CURRENCY FORMAT
======================================== */

function formatUSD(amount) {
    return amount.toLocaleString("en-US", {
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

    document.getElementById("characterCount")
        .textContent = characterCount;

    calculateTotal();
}


/* ========================================
   4. PRICE CALCULATOR
======================================== */

function calculateTotal() {

    let addonTotal = characterCount * CHARACTER_PRICE;

    const selectedAddons = [];

    document.querySelectorAll(".addon-checkbox:checked")
        .forEach(addon => {

            addonTotal += Number(addon.value);

            selectedAddons.push({
                name: addon.dataset.name,
                price: Number(addon.value)
            });
        });

    if (characterCount > 0) {
        selectedAddons.push({
            name: `Additional Characters (${characterCount})`,
            price: characterCount * CHARACTER_PRICE
        });
    }

    const finalTotal = BASE_PRICE + addonTotal;

    document.getElementById("summaryBase")
        .textContent = formatUSD(BASE_PRICE);

    document.getElementById("addonTotal")
        .textContent = formatUSD(addonTotal);

    document.getElementById("finalTotal")
        .textContent = formatUSD(finalTotal);

    // Update minimum payment
    paymentInput.min = finalTotal.toFixed(2);

    // Update payment automatically if it is blank,
    // invalid, or still equal to the previous total.
    const previousTotal = Number(paymentInput.dataset.total || BASE_PRICE);
    const currentPayment = Number(paymentInput.value);

    if (!paymentInput.value || currentPayment === previousTotal ||
        currentPayment < finalTotal) {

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


// Recalculate whenever a checkbox changes
document.querySelectorAll(".addon-checkbox")
    .forEach(addon => {
        addon.addEventListener("change", calculateTotal);
    });


/* ========================================
   5. PAYMENT VALIDATION
======================================== */

paymentInput.addEventListener("input", () => {

    const total = calculateTotal().finalTotal;
    const payment = Number(paymentInput.value);

    if (paymentInput.value === "" || payment < total) {

        paymentInput.setCustomValidity(
            `Payment must be at least ${formatUSD(total)}.`
        );

    } else {

        paymentInput.setCustomValidity("");
    }

});


/* ========================================
   6. FORM VALIDATION
======================================== */

form.addEventListener("submit", function(event) {

    event.preventDefault();

    // Check all required fields
    if (!form.reportValidity()) {
        return;
    }

    // Check reference image
    const referenceFile =
        document.getElementById("characterReference").files[0];

    if (!referenceFile) {
        alert("Please upload your character reference.");
        return;
    }

    // Check payment
    const prices = calculateTotal();
    const payment = Number(paymentInput.value);

    if (!Number.isFinite(payment) ||
        payment < prices.finalTotal) {

        paymentInput.setCustomValidity(
            `Please enter at least ${formatUSD(prices.finalTotal)}.`
        );

        paymentInput.reportValidity();
        return;
    }

    paymentInput.setCustomValidity("");

    // Gather customer information
    const customer = {
        username: document.getElementById("username").value.trim(),
        email: document.getElementById("email").value.trim(),

        pose: document.getElementById("pose").value.trim(),
        colors: document.getElementById("colors").value.trim(),
        details: document.getElementById("details").value.trim(),
        usage: document.getElementById("usage").value,
        instructions: document.getElementById("instructions").value.trim(),

        referenceLink: document.getElementById("referenceLink").value.trim(),
        otherRequest: document.getElementById("otherRequest").value.trim(),

        referenceFileName: referenceFile.name,
        referenceFileType: referenceFile.type,

        characterCount: characterCount,
        addons: prices.addons,

        basePrice: prices.basePrice,
        addonTotal: prices.addonTotal,
        finalTotal: prices.finalTotal,
        paymentAmount: payment
    };

    // Save request for checkout page
    try {
        sessionStorage.setItem(
            "commissionRequest",
            JSON.stringify(customer)
        );
    } catch (error) {
        alert("Unable to save your request. Please try again.");
        return;
    }

    // Proceed to checkout
    window.location.href = "verification.html";

});


/* ========================================
   7. CANCEL BUTTON
======================================== */

document.getElementById("cancelButton")
    .addEventListener("click", () => {

        if (window.history.length > 1) {
            window.history.back();
        } else {
            window.location.href = "index.html";
        }

    });


/* ========================================
   8. INITIAL CALCULATION
======================================== */

paymentInput.dataset.total = BASE_PRICE.toFixed(2);

calculateTotal();


const usageSelect = document.getElementById("usage");

const commercialAddon = document.querySelector(
    '.addon-checkbox[data-name="Commercial Usage"]'
);

usageSelect.addEventListener("change", () => {

    commercialAddon.checked =
        usageSelect.value === "Commercial Use";

    calculateTotal();

});
