function formatLocalDateKey(date) {
  var year = date.getFullYear();
  var month = String(date.getMonth() + 1).padStart(2, "0");
  var day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

function createDateOptions() {
  var today = new Date();
  var options = [];

  for (var offset = 0; offset < 3; offset += 1) {
    var date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
    options.push({
      key: formatLocalDateKey(date),
      offset: offset,
      relativeLabel: offset === 0 ? "Today" : offset === 1 ? "Tomorrow" : date.toLocaleDateString(undefined, { weekday: "long" }),
      dayNumber: date.toLocaleDateString(undefined, { day: "2-digit" }),
      monthLabel: date.toLocaleDateString(undefined, { month: "short" }).toUpperCase(),
      displayLabel: date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })
    });
  }

  return options;
}

var DATE_OPTIONS = createDateOptions();
var SEAT_ROWS = ["A", "B", "C", "D", "E", "F", "G", "H"];
var BOOKING_STORAGE_KEY = "reelseat.bookings.v1";
var bookingState = {
  selectedMovieId: MOVIES[0].id,
  selectedDateKey: DATE_OPTIONS[0].key,
  selectedShowtimeId: MOVIES[0].showtimes[1].id,
  seatMaps: {},
  bookings: [],
  storageReady: false
};

function getAvailableDates() {
  return DATE_OPTIONS.map(function (date) {
    return {
      key: date.key,
      offset: date.offset,
      relativeLabel: date.relativeLabel,
      dayNumber: date.dayNumber,
      monthLabel: date.monthLabel,
      displayLabel: date.displayLabel
    };
  });
}

function getBookingSelection() {
  var movie = MOVIES.find(function (item) {
    return item.id === bookingState.selectedMovieId;
  });
  var date = DATE_OPTIONS.find(function (item) {
    return item.key === bookingState.selectedDateKey;
  });
  var showtime = movie.showtimes.find(function (item) {
    return item.id === bookingState.selectedShowtimeId;
  });

  return {
    movie: movie,
    date: date,
    showtime: showtime,
    prices: TICKET_PRICES
  };
}

function selectMovie(movieId) {
  var movie = MOVIES.find(function (item) {
    return item.id === movieId;
  });

  if (!movie) {
    return { ok: false, message: "That movie is not available." };
  }

  if (bookingState.selectedMovieId !== movie.id) {
    bookingState.selectedMovieId = movie.id;
    bookingState.selectedShowtimeId = movie.showtimes[0].id;
  }

  return { ok: true, selection: getBookingSelection() };
}

function selectDate(dateKey) {
  var date = DATE_OPTIONS.find(function (item) {
    return item.key === dateKey;
  });

  if (!date) {
    return { ok: false, message: "Choose one of the dates shown." };
  }

  bookingState.selectedDateKey = date.key;
  return { ok: true, selection: getBookingSelection() };
}

function selectShowtime(movieId, showtimeId) {
  var movie = MOVIES.find(function (item) {
    return item.id === movieId;
  });

  if (!movie) {
    return { ok: false, message: "That movie is not available." };
  }

  var showtime = movie.showtimes.find(function (item) {
    return item.id === showtimeId;
  });

  if (!showtime) {
    return { ok: false, message: "That showtime is not available for this movie." };
  }

  bookingState.selectedMovieId = movie.id;
  bookingState.selectedShowtimeId = showtime.id;
  return { ok: true, selection: getBookingSelection() };
}

function getSeatMapKey() {
  return getSeatMapKeyFor(
    bookingState.selectedMovieId,
    bookingState.selectedDateKey,
    bookingState.selectedShowtimeId
  );
}

function getSeatMapKeyFor(movieId, dateKey, showtimeId) {
  return movieId + "|" + dateKey + "|" + showtimeId;
}

function createSeatMap(mapKey) {
  var bookedSeatPatterns = [
    ["A3", "B5", "D8", "G2"],
    ["A6", "C2", "E9", "H4"],
    ["B2", "C8", "F5", "G9"],
    ["A9", "D3", "E6", "H7"],
    ["B7", "C4", "F1", "H10"],
    ["A2", "D10", "E3", "G6"]
  ];
  var patternIndex = 0;
  var seats = [];

  for (var index = 0; index < mapKey.length; index += 1) {
    patternIndex = (patternIndex + mapKey.charCodeAt(index)) % bookedSeatPatterns.length;
  }

  var bookedSeats = bookedSeatPatterns[patternIndex];
  SEAT_ROWS.forEach(function (row, rowIndex) {
    for (var seatNumber = 1; seatNumber <= 10; seatNumber += 1) {
      var seatId = row + seatNumber;
      var seatClass = rowIndex < 2 ? "silver" : rowIndex < 5 ? "gold" : "platinum";
      var isSavedBooking = bookingState.bookings.some(function (booking) {
        return getSeatMapKeyFor(booking.movieId, booking.dateKey, booking.showtimeId) === mapKey &&
          booking.seats.indexOf(seatId) >= 0;
      });
      seats.push({
        id: seatId,
        row: row,
        number: seatNumber,
        seatClass: seatClass,
        price: TICKET_PRICES[seatClass],
        status: bookedSeats.indexOf(seatId) >= 0 || isSavedBooking ? "booked" : "available"
      });
    }
  });

  return seats;
}

function getCurrentSeatMap() {
  var mapKey = getSeatMapKey();
  if (!bookingState.seatMaps[mapKey]) {
    bookingState.seatMaps[mapKey] = createSeatMap(mapKey);
  }

  return bookingState.seatMaps[mapKey].map(function (seat) {
    return {
      id: seat.id,
      row: seat.row,
      number: seat.number,
      seatClass: seat.seatClass,
      price: seat.price,
      status: seat.status
    };
  });
}

function getSelectedSeats() {
  return getCurrentSeatMap().filter(function (seat) {
    return seat.status === "selected";
  });
}

function toggleSeatSelection(seatId) {
  var mapKey = getSeatMapKey();
  var seatMap = bookingState.seatMaps[mapKey] || createSeatMap(mapKey);
  bookingState.seatMaps[mapKey] = seatMap;

  var seat = seatMap.find(function (item) {
    return item.id === seatId;
  });

  if (!seat) {
    return { ok: false, message: "That seat does not exist." };
  }

  if (seat.status === "booked") {
    return { ok: false, message: "That seat is already booked." };
  }

  if (seat.status === "selected") {
    seat.status = "available";
    return {
      ok: true,
      message: "Seat " + seat.id + " removed from your selection.",
      seats: getCurrentSeatMap(),
      selectedSeats: getSelectedSeats()
    };
  }

  if (getSelectedSeats().length >= 6) {
    return { ok: false, message: "You can select up to 6 seats per booking." };
  }

  seat.status = "selected";
  return {
    ok: true,
    message: "Seat " + seat.id + " selected.",
    seats: getCurrentSeatMap(),
    selectedSeats: getSelectedSeats()
  };
}

function isValidDateKey(dateKey) {
  var parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!parts) {
    return false;
  }

  var date = new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]));
  return formatLocalDateKey(date) === dateKey;
}

function isValidBookingRecord(booking) {
  if (!booking || typeof booking !== "object") {
    return false;
  }

  if (typeof booking.id !== "string" || !/^(?:MLS|RS)-[A-Z0-9-]+$/.test(booking.id) ||
      typeof booking.name !== "string" || !booking.name.trim() || booking.name.length > 60 ||
      typeof booking.phone !== "string" || !/^[0-9]{10}$/.test(booking.phone) ||
      !isValidDateKey(booking.dateKey) || !Array.isArray(booking.seats) ||
      booking.seats.length < 1 || booking.seats.length > 6 ||
      typeof booking.total !== "number" || !Number.isInteger(booking.total) ||
      typeof booking.createdAt !== "string" || isNaN(Date.parse(booking.createdAt))) {
    return false;
  }

  var movie = MOVIES.find(function (item) {
    return item.id === booking.movieId;
  });
  if (!movie || !movie.showtimes.some(function (item) { return item.id === booking.showtimeId; })) {
    return false;
  }

  var seenSeats = Object.create(null);
  var expectedTotal = 0;
  for (var index = 0; index < booking.seats.length; index += 1) {
    var seatId = booking.seats[index];
    if (typeof seatId !== "string" || !/^[A-H](?:[1-9]|10)$/.test(seatId) || seenSeats[seatId]) {
      return false;
    }

    seenSeats[seatId] = true;
    var rowIndex = SEAT_ROWS.indexOf(seatId.charAt(0));
    var seatClass = rowIndex < 2 ? "silver" : rowIndex < 5 ? "gold" : "platinum";
    expectedTotal += TICKET_PRICES[seatClass];
  }

  return booking.total === expectedTotal;
}

function isValidBookingList(bookings) {
  if (!Array.isArray(bookings)) {
    return false;
  }

  var seenBookingIds = Object.create(null);
  var seenShowSeats = Object.create(null);
  for (var index = 0; index < bookings.length; index += 1) {
    var booking = bookings[index];
    if (!isValidBookingRecord(booking) || seenBookingIds[booking.id]) {
      return false;
    }

    seenBookingIds[booking.id] = true;
    var showKey = getSeatMapKeyFor(booking.movieId, booking.dateKey, booking.showtimeId);
    for (var seatIndex = 0; seatIndex < booking.seats.length; seatIndex += 1) {
      var showSeatKey = showKey + "|" + booking.seats[seatIndex];
      if (seenShowSeats[showSeatKey]) {
        return false;
      }
      seenShowSeats[showSeatKey] = true;
    }
  }

  return true;
}

function copyBooking(booking) {
  return {
    id: booking.id,
    movieId: booking.movieId,
    dateKey: booking.dateKey,
    showtimeId: booking.showtimeId,
    seats: booking.seats.slice(),
    name: booking.name,
    phone: booking.phone,
    total: booking.total,
    createdAt: booking.createdAt
  };
}

function getBookings() {
  return bookingState.bookings.map(copyBooking);
}

function getMostRecentBooking() {
  var bookings = getBookings();
  return bookings.length ? bookings[bookings.length - 1] : null;
}

function formatDateDisplay(dateKey) {
  var parts = dateKey.split("-");
  var date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

function loadBookings() {
  var storedValue;
  try {
    storedValue = localStorage.getItem(BOOKING_STORAGE_KEY);
  } catch (error) {
    return { ok: false, message: "Browser storage is unavailable. Bookings cannot be loaded or saved." };
  }

  if (storedValue === null) {
    bookingState.bookings = [];
    bookingState.storageReady = true;
    return { ok: true, bookings: [] };
  }

  var bookings;
  try {
    bookings = JSON.parse(storedValue);
  } catch (error) {
    return { ok: false, message: "Saved bookings could not be read. They were left unchanged." };
  }

  if (!isValidBookingList(bookings)) {
    return { ok: false, message: "Saved booking data is invalid. It was left unchanged." };
  }

  bookingState.bookings = bookings;
  bookingState.storageReady = true;
  return { ok: true, bookings: getBookings() };
}

function saveBookings(bookings) {
  var storedValue = JSON.stringify(bookings);
  try {
    localStorage.setItem(BOOKING_STORAGE_KEY, storedValue);
  } catch (error) {
    return { ok: false, message: "Could not save in this browser. Check storage availability and try again." };
  }

  return { ok: true };
}

function createBookingId() {
  var bookingId;
  do {
    bookingId = "MLS-" + Date.now().toString(36).toUpperCase() + "-" +
      Math.random().toString(36).slice(2, 6).toUpperCase();
  } while (bookingState.bookings.some(function (booking) { return booking.id === bookingId; }));
  return bookingId;
}

function updateCachedSeatStatuses(booking, status) {
  var mapKey = getSeatMapKeyFor(booking.movieId, booking.dateKey, booking.showtimeId);
  var seatMap = bookingState.seatMaps[mapKey];
  if (!seatMap) {
    return;
  }

  booking.seats.forEach(function (seatId) {
    var seat = seatMap.find(function (item) { return item.id === seatId; });
    if (seat) {
      seat.status = status;
    }
  });
}

function confirmBooking(name, phone) {
  if (!bookingState.storageReady) {
    return { ok: false, message: "Bookings are not ready because browser storage could not be read." };
  }

  if (typeof name !== "string" || !name.trim()) {
    return { ok: false, message: "Enter your name." };
  }

  var cleanName = name.trim();
  if (cleanName.length > 60) {
    return { ok: false, message: "Your name must be 60 characters or fewer." };
  }

  if (typeof phone !== "string" || !/^[0-9]{10}$/.test(phone)) {
    return { ok: false, message: "Enter a valid 10-digit phone number." };
  }

  var selectedSeats = getSelectedSeats();
  if (!selectedSeats.length) {
    return { ok: false, message: "Select at least one seat before booking." };
  }
  if (selectedSeats.length > 6) {
    return { ok: false, message: "You can book up to 6 seats at a time." };
  }

  var selection = getBookingSelection();
  var booking = {
    id: createBookingId(),
    movieId: selection.movie.id,
    dateKey: selection.date.key,
    showtimeId: selection.showtime.id,
    seats: selectedSeats.map(function (seat) { return seat.id; }),
    name: cleanName,
    phone: phone,
    total: selectedSeats.reduce(function (sum, seat) { return sum + seat.price; }, 0),
    createdAt: new Date().toISOString()
  };
  var nextBookings = bookingState.bookings.concat([booking]);
  var saveResult = saveBookings(nextBookings);
  if (!saveResult.ok) {
    return saveResult;
  }

  bookingState.bookings = nextBookings;
  updateCachedSeatStatuses(booking, "booked");
  return {
    ok: true,
    message: "Booking confirmed. Your booking ID is " + booking.id + ".",
    booking: copyBooking(booking)
  };
}

function cancelBooking(bookingId) {
  if (!bookingState.storageReady) {
    return { ok: false, message: "Bookings are not ready because browser storage could not be read." };
  }

  var booking = bookingState.bookings.find(function (item) {
    return item.id === bookingId;
  });
  if (!booking) {
    return { ok: false, message: "That booking could not be found." };
  }

  var nextBookings = bookingState.bookings.filter(function (item) {
    return item.id !== bookingId;
  });
  var saveResult = saveBookings(nextBookings);
  if (!saveResult.ok) {
    return saveResult;
  }

  bookingState.bookings = nextBookings;
  updateCachedSeatStatuses(booking, "available");
  return {
    ok: true,
    message: "Booking " + booking.id + " cancelled. Its seats are available again.",
    booking: copyBooking(booking)
  };
}

