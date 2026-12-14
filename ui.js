function renderMovieCards() {
  var movieGrid = document.getElementById("movie-grid");
  var selection = getBookingSelection();

  movieGrid.innerHTML = MOVIES.map(function (movie, index) {
    var isSelected = movie.id === selection.movie.id;
    var posterLines = movie.posterLines.join("<br>");
    var showtimes = movie.showtimes.map(function (showtime) {
      var isActive = isSelected && showtime.id === selection.showtime.id;
      return '<button class="showtime' + (isActive ? " time-active" : "") +
        '" type="button" data-movie-id="' + movie.id +
        '" data-showtime-id="' + showtime.id +
        '" aria-pressed="' + isActive + '">' + showtime.label + "</button>";
    }).join("");

    return '<article class="movie-card' + (isSelected ? " movie-selected" : "") + '">' +
      '<button class="movie-select" type="button" data-movie-id="' + movie.id +
      '" aria-pressed="' + isSelected + '">' +
      '<div class="poster ' + movie.posterClass + '" aria-hidden="true">' +
      '<span class="poster-mark">' + String(index + 1).padStart(2, "0") + " / FEATURE</span>" +
      '<span class="poster-art">' + movie.posterArt + "</span>" +
      '<span class="poster-title">' + posterLines + "</span></div>" +
      '<div class="movie-details"><div class="movie-title-line"><h3>' + movie.title +
      '</h3><span class="rating">' + movie.rating + "</span></div>" +
      "<p>" + movie.genre + " <i>·</i> " + movie.durationMinutes + " min</p></div></button>" +
      '<div class="showtimes" aria-label="Showtimes for ' + movie.title + '">' + showtimes + "</div>" +
      "</article>";
  }).join("");
}

function renderDateOptions() {
  var datePicker = document.getElementById("date-picker");
  var selectedDate = getBookingSelection().date;

  datePicker.innerHTML = getAvailableDates().map(function (date) {
    var isSelected = date.key === selectedDate.key;
    return '<button class="date-option' + (isSelected ? " date-active" : "") +
      '" type="button" data-date-key="' + date.key + '" aria-pressed="' + isSelected + '">' +
      "<span>" + date.relativeLabel + "</span><strong>" + date.dayNumber +
      "</strong><small>" + date.monthLabel + "</small></button>";
  }).join("");
}

function renderSelectedShow() {
  var selection = getBookingSelection();
  document.getElementById("selected-movie-name").textContent = selection.movie.title;
  document.getElementById("selected-show-date").textContent =
    selection.date.relativeLabel + " · " + selection.date.displayLabel;
  document.getElementById("selected-showtime").textContent = selection.showtime.label;
}

function renderSeatMap() {
  var seatMapElement = document.getElementById("seat-map");
  var seats = getCurrentSeatMap();

  seatMapElement.innerHTML = SEAT_ROWS.map(function (row) {
    var rowSeats = seats.filter(function (seat) {
      return seat.row === row;
    });
    var seatButtons = rowSeats.map(function (seat) {
      var statusClass = seat.status === "selected" ? " selected" : seat.status === "booked" ? " booked" : "";
      var disabled = seat.status === "booked" ? " disabled" : "";
      return '<button class="seat ' + seat.seatClass + statusClass +
        '" type="button" data-seat-id="' + seat.id +
        '" aria-label="' + seat.id + " " + seat.status + " seat, ₹" + seat.price +
        '" aria-pressed="' + (seat.status === "selected") + '"' + disabled + "></button>";
    }).join("");

    return '<div class="seat-row"><span class="row-label">' + row + "</span>" + seatButtons + "</div>";
  }).join("");
}

function renderBookingSummary() {
  var selectedSeats = getSelectedSeats();
  var total = selectedSeats.reduce(function (sum, seat) {
    return sum + seat.price;
  }, 0);

  document.getElementById("selected-seats-list").textContent = selectedSeats.length
    ? selectedSeats.map(function (seat) { return seat.id; }).join(", ")
    : "None";
  document.getElementById("price-per-seat-list").textContent = selectedSeats.length
    ? selectedSeats.map(function (seat) { return seat.id + " ₹" + seat.price; }).join(" · ")
    : "—";
  document.getElementById("total-price").textContent = "₹" + total;
}

function renderTicket(booking) {
  var ticketPanel = document.getElementById("ticket-panel");
  if (!booking) {
    ticketPanel.hidden = true;
    return;
  }

  var movie = MOVIES.find(function (item) { return item.id === booking.movieId; });
  var showtime = movie.showtimes.find(function (item) { return item.id === booking.showtimeId; });
  ticketPanel.hidden = false;
  document.getElementById("ticket-copy").textContent = "Booking confirmed for " + booking.name + ".";
  document.getElementById("ticket-admit").textContent = "MLSEAT · ADMIT " + booking.seats.length;
  document.getElementById("ticket-movie").textContent = movie.title;
  document.getElementById("ticket-showtime").textContent =
    formatDateDisplay(booking.dateKey) + " · " + showtime.label;
  document.getElementById("ticket-seats").textContent = booking.seats.join(", ");
  document.getElementById("ticket-total").textContent = "₹" + booking.total;
  document.getElementById("ticket-booking-id").textContent = booking.id;
}

function renderBookings() {
  var bookingList = document.getElementById("bookings-list");
  var bookings = getBookings();
  document.getElementById("booking-count").textContent =
    bookings.length + (bookings.length === 1 ? " BOOKING" : " BOOKINGS");

  if (!bookings.length) {
    bookingList.innerHTML = '<p class="empty-bookings">No bookings yet. Confirm a booking and it will appear here.</p>';
    return;
  }

  bookingList.innerHTML = bookings.map(function (booking) {
    var movie = MOVIES.find(function (item) { return item.id === booking.movieId; });
    var showtime = movie.showtimes.find(function (item) { return item.id === booking.showtimeId; });
    return '<article class="booking-item"><div class="booking-poster ' + movie.posterClass +
      '" aria-hidden="true">' + movie.posterArt + '</div><div class="booking-details">' +
      "<h3>" + movie.title + "</h3><p>" + formatDateDisplay(booking.dateKey) +
      " · " + showtime.label + "</p><span>Seats " + booking.seats.join(", ") +
      " · ₹" + booking.total + "</span><small>Booking ID " + booking.id +
      '</small></div><button class="button button-cancel" type="button" data-cancel-booking-id="' +
      booking.id + '">Cancel</button></article>';
  }).join("");
}

function showSelectionMessage(message, isError) {
  var messageBox = document.getElementById("selection-message");
  messageBox.textContent = message;
  messageBox.classList.toggle("is-error", isError);
}

function showSeatMessage(message, isError) {
  var messageBox = document.getElementById("seat-message");
  messageBox.textContent = message;
  messageBox.classList.toggle("is-error", isError);
}

function showBookingMessage(message, isError) {
  var messageBox = document.getElementById("booking-message");
  messageBox.textContent = message;
  messageBox.classList.toggle("is-error", isError);
}

function showBookingsMessage(message, isError) {
  var messageBox = document.getElementById("bookings-message");
  messageBox.textContent = message;
  messageBox.classList.toggle("is-error", isError);
}

function renderSelection() {
  renderMovieCards();
  renderDateOptions();
  renderSelectedShow();
  renderSeatMap();
  renderBookingSummary();
}

function applySelectionResult(result, message, focusSelector) {
  if (!result.ok) {
    showSelectionMessage(result.message, true);
    return;
  }

  renderSelection();
  showSelectionMessage(message, false);

  if (focusSelector) {
    var selectedControl = document.querySelector(focusSelector);
    if (selectedControl) {
      selectedControl.focus();
    }
  }
}

function initializeMovieSelection() {
  var movieGrid = document.getElementById("movie-grid");
  var datePicker = document.getElementById("date-picker");
  var seatMap = document.getElementById("seat-map");
  var bookingForm = document.getElementById("booking-form");
  var bookingsList = document.getElementById("bookings-list");
  var storageResult = loadBookings();

  renderSelection();
  renderBookings();
  renderTicket(getMostRecentBooking());
  if (!storageResult.ok) {
    showBookingMessage(storageResult.message, true);
    showBookingsMessage(storageResult.message, true);
  }

  movieGrid.addEventListener("click", function (event) {
    if (!(event.target instanceof Element)) {
      return;
    }

    var showtimeButton = event.target.closest("button[data-showtime-id]");
    if (showtimeButton && movieGrid.contains(showtimeButton)) {
      var movieId = showtimeButton.dataset.movieId;
      var showtimeId = showtimeButton.dataset.showtimeId;
      applySelectionResult(
        selectShowtime(movieId, showtimeId),
        "Showtime selected. Seat selection comes next.",
        '[data-movie-id="' + movieId + '"][data-showtime-id="' + showtimeId + '"]'
      );
      return;
    }

    var movieButton = event.target.closest("button[data-movie-id]");
    if (movieButton && movieGrid.contains(movieButton)) {
      var selectedMovieId = movieButton.dataset.movieId;
      applySelectionResult(
        selectMovie(selectedMovieId),
        "Movie selected. Choose a date and showtime.",
        '.movie-select[data-movie-id="' + selectedMovieId + '"]'
      );
    }
  });

  datePicker.addEventListener("click", function (event) {
    if (!(event.target instanceof Element)) {
      return;
    }

    var dateButton = event.target.closest("button[data-date-key]");
    if (!dateButton || !datePicker.contains(dateButton)) {
      return;
    }

    var dateKey = dateButton.dataset.dateKey;
    applySelectionResult(
      selectDate(dateKey),
      "Date selected. Choose a showtime.",
      '[data-date-key="' + dateKey + '"]'
    );
  });

  seatMap.addEventListener("click", function (event) {
    if (!(event.target instanceof Element)) {
      return;
    }

    var seatButton = event.target.closest("button[data-seat-id]");
    if (!seatButton || !seatMap.contains(seatButton)) {
      return;
    }

    var result = toggleSeatSelection(seatButton.dataset.seatId);
    if (!result.ok) {
      showSeatMessage(result.message, true);
      return;
    }

    renderSeatMap();
    renderBookingSummary();
    showSeatMessage(result.message, false);
    var updatedSeat = seatMap.querySelector('[data-seat-id="' + seatButton.dataset.seatId + '"]');
    if (updatedSeat) {
      updatedSeat.focus();
    }
  });

  bookingForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var result = confirmBooking(
      document.getElementById("customer-name").value,
      document.getElementById("customer-phone").value
    );

    if (!result.ok) {
      showBookingMessage(result.message, true);
      return;
    }

    bookingForm.reset();
    renderSelection();
    renderBookings();
    renderTicket(result.booking);
    showBookingMessage(result.message, false);
    showBookingsMessage("Your booking has been saved in this browser.", false);
  });

  bookingsList.addEventListener("click", function (event) {
    if (!(event.target instanceof Element)) {
      return;
    }

    var cancelButton = event.target.closest("button[data-cancel-booking-id]");
    if (!cancelButton || !bookingsList.contains(cancelButton)) {
      return;
    }

    var result = cancelBooking(cancelButton.dataset.cancelBookingId);
    if (!result.ok) {
      showBookingsMessage(result.message, true);
      return;
    }

    renderBookings();
    renderSelection();
    renderTicket(getMostRecentBooking());
    showBookingsMessage(result.message, false);
  });
}

initializeMovieSelection();
