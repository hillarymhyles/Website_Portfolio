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




document.addEventListener("DOMContentLoaded", function () {

    const cards = document.querySelectorAll(".artcom-card");
    const continueButton = document.getElementById("artcom-continue-button");

    let selectedCommission = null;

    // Initially disable button
    continueButton.disabled = true;

    // Listen for card clicks
    cards.forEach(function(card) {

        card.addEventListener("click", function() {

            // Remove previous selection
            cards.forEach(function(item) {
                item.classList.remove("artcom-selected");
            });

            // Highlight clicked card
            card.classList.add("artcom-selected");

            // Save selected commission
            selectedCommission = card.getAttribute("data-commission");

            // Enable button
            continueButton.disabled = false;

            console.log("Selected:", selectedCommission);

        });

    });

    // Footer button
    continueButton.addEventListener("click", function() {

        if (selectedCommission === null) return;

        if (selectedCommission === "bust") {
            window.location.href = "bust.html";
        }

        else if (selectedCommission === "halfbody") {
            window.location.href = "halfbody.html";
        }

        else if (selectedCommission === "fullbody") {
            window.location.href = "fullbody.html";
        }

    });

});
