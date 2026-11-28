# Optional GPS speedometer

The optional gauge takes the MAGI cockpit's full RAM / STORAGE / NET bay at a
confirmed stop or after two moving fixes near or above 3 mph. The hardware bay
returns after three seconds without a usable speed fix. At 0 mph a Color 1
pulse traces the empty curve. In motion the dot follows the last completed bar
in that bar's speed-band color. The bars use the active
overlay theme's foreground, Color 6 and blue roles. The speed and unit follow
the current speed band. The bars ease to each new speed, and Color 2 marks
the last fully filled bar. The headline uses the blue role at the limit.
Add `&speedUnit=kmh` for km/h or `&speedometerStyle=reference`
for a standalone gauge in the upper-left camera area.

Open `/?panel=dashboard&message=cockpit&speedometer=demo` for a 31-second
fictional delivery loop with gradual acceleration and braking. It includes reaching and exceeding 35 mph,
a turn onto a 25 mph road, a stop, a 45 mph road, and a brief GPS dropout.
The demo uses page-local data and works with the usual panel and alert pins.

### Phone GPS over Wi-Fi

1. Put the phone and the computer on the same private Wi-Fi network, or
   connect the computer to the phone's hotspot.
2. Start a TCP server in the phone's GPS-sharing app and enable NMEA RMC fixes
   at around one per second. Use TCP server mode in
   [gpsdRelay for Android](https://github.com/project-kaat/gpsdRelay), or Socket
   mode in [GPS 2 IP for iPhone](https://docs.gps2ip.capsicumdreams.com/faq).
   Verify it sends fresh fixes with the screen locked and the delivery app open.
3. Replace `PHONE_IP` and `PHONE_PORT` with the address and port shown by the
   app, then open `/?panel=dashboard&message=cockpit&speedometer=1`.

   ```sh
   OVERLAY_VEHICLE_SPEED=1 OVERLAY_VEHICLE_NMEA_ADDR=PHONE_IP:PHONE_PORT cargo run --release --locked
   ```

The overlay pulls GPS fixes directly from the phone over one TCP connection.
It reconnects automatically and ignores replayed fixes. The phone app provides
the stream independently of Bluetooth pairing. For a USB GPS receiver, omit
`OVERLAY_VEHICLE_NMEA_ADDR` and run [gpsd](https://gpsd.io/) on `127.0.0.1:2947`.

### Optional speed limits

Run [Valhalla locally](https://github.com/valhalla/valhalla/blob/master/docker/README.md)
with OpenStreetMap tiles for your delivery area and publish its port on
`127.0.0.1:8002` (Docker `-p 127.0.0.1:8002:8002`). Set
`OVERLAY_VEHICLE_MAP=1` alongside `OVERLAY_VEHICLE_SPEED=1` when starting the overlay.

The latest matched road's mapped limit sets the full scale. Above that limit,
the gauge fills and the readout keeps showing actual speed. The overlay rechecks
the map after about 30 seconds, 200 m of displacement, or a detected turn,
with at least eight seconds between requests and a 20-second retry after a
failed match. Lookups run only while moving and the live gauge is being viewed.
Speed stays visible with an unknown limit between usable matches. Sparse
lookups and map coverage can miss recent, temporary, or variable limits.

GPS readings travel over the private phone-to-computer connection and map
requests stay on the same computer. The overlay keeps a short trace in memory for
matching and sends only speed and limit to the browser.
