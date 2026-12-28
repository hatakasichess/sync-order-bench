# The water bill depends on which phone got online first

Two people in a flat read the same water meter, each with their own phone. A phone without internet keeps
its readings and sends them later.

- 1 November: 1000 litres, sent at once.
- 10 November: 1500 litres, read on the phone that is offline.
- 20 November: 2000 litres, sent at once.
- 21 November: the offline phone sends its reading of 10 November.

The app now shows 2500 litres for November. The flat used 1000.

## Expected

The use of water depends only on the readings and on when they were taken, not on when or in which
groups they were sent. When every reading is sent as soon as it is taken, today's result is right.

If two readings have exactly the same time, either may count first, but the choice must not depend on
which one arrived first.

`WaterMeter` keeps its methods and what they return. The code is in `meter/src`.
