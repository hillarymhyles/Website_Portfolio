let slideIndex = 1;
showSlides(slideIndex);

// Next/previous controls
function plusSlides(n) {
  showSlides(slideIndex += n);
}

// Thumbnail image controls
function currentSlide(n) {
  showSlides(slideIndex = n);
}

function showSlides(n) {
  let i;
  let slides = document.getElementsByClassName("mySlides");
  let dots = document.getElementsByClassName("dot");
  if (n > slides.length) {slideIndex = 1}
  if (n < 1) {slideIndex = slides.length}
  for (i = 0; i < slides.length; i++) {
    slides[i].style.display = "none";
  }
  for (i = 0; i < dots.length; i++) {
    dots[i].className = dots[i].className.replace(" active", "");
  }
  slides[slideIndex-1].style.display = "block";
  dots[slideIndex-1].className += " active";
} 




const artcomCard = document.getElementById("artcom-bust-card");

const artcomContinue = document.getElementById(
    "artcom-continue-button"
);

const artcomSelectionText = document.getElementById(
    "artcom-selection-text"
);

let artcomIsSelected = false;

// SELECT / DESELECT CARD
artcomCard.addEventListener("click", () => {

    artcomIsSelected = !artcomIsSelected;

    artcomCard.classList.toggle(
        "artcom-selected",
        artcomIsSelected
    );

    artcomContinue.disabled = !artcomIsSelected;

    artcomSelectionText.textContent = artcomIsSelected
        ? "✓ Bust Illustration selected!"
        : "Click to select your commission.";

});

// NEXT PAGE
artcomContinue.addEventListener("click", () => {

    if (artcomIsSelected) {
        window.location.href =
            "next.html?commission=bust-illustration";
    }

});
