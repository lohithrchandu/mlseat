# MLseat — Movie Seat Booking

A browser-based movie seat booking project made with plain HTML, CSS, and vanilla JavaScript. It supports movie/showtime selection, seat selection, booking validation, ticket IDs, and saved bookings with cancellation. It does not process real payments.

## Requirements

- Windows, macOS, or Linux.
- A modern browser such as Chrome, Edge, Firefox, or Safari.
- Keep `index.html`, `style.css`, `data.js`, `booking.js`, and `ui.js` together in the same folder.

No packages, frameworks, build tools, backend, or web server are required.

The HTML loads the plain JavaScript files in this order: `data.js`, `booking.js`, then `ui.js`.

Bookings are stored in this browser's local storage on this computer, including the name and phone number entered on the form. They are not sent to a server. Use sample details for demonstrations, and open the project in the same browser to see saved bookings.

## Run it

Open the project folder and double-click `index.html`, or run a command from that folder:

**Windows PowerShell**

```powershell
Start-Process .\index.html
```

**macOS Terminal**

```sh
open index.html
```

**Linux terminal**

```sh
xdg-open index.html
```

If needed, first change to the folder where you saved the project. For example, in PowerShell:

```powershell
cd "C:\path\to\movie-project"
```
