Build a complete, production-quality interactive learning platform called:

OBSERVABILITY LAB
“Learn Observability by Breaking a System”

IMPORTANT:
This is NOT a static documentation website.
This must be a hands-on interactive observability simulator where the learner controls a simulated ride-share production system from the UI and visually sees how requests, failures, logs, metrics, traces, SLOs, alerts, service maps, profiling and RUM change in real time.

The entire experience should teach observability by DOING rather than just reading.

Use simulated/local data only. No real production infrastructure and no external API keys are required.

==================================================
1. CORE LEARNING EXPERIENCE
==================================================

Create a realistic simulated ride-share booking platform:

User / Mobile App
      ↓
API Gateway
      ↓
Booking Service
      ↓
Payment Service
      ↓
Driver Matching Service
      ↓
Redis / Database
      ↓
Notification Service

The learner should be able to click:

“Send Booking Request”

and see an animated request travel through the entire architecture.

Every request must have:

- booking_id
- request_id
- trace_id
- span_id
- parent_span_id
- timestamp
- service
- endpoint
- HTTP status
- latency
- region
- payment method
- service version

The same trace_id must follow the request through every service.

Show W3C-style:

traceparent

and explain how trace context propagates across network hops.

==================================================
2. LIVE TRAFFIC CONTROL
==================================================

Create a powerful simulation control panel.

Controls:

- RPS / requests per second
- Traffic slider
- Low traffic
- Normal traffic
- High traffic
- Traffic spike
- Burst traffic
- Request count
- Run 10 requests
- Run 100 requests
- Run 1000 simulated requests
- Play
- Pause
- Step
- Reset
- Simulation speed: 0.5x / 1x / 2x / 5x

Show animated request particles moving through the service topology.

Example:

🟢 Request
    ↓
Gateway
    ↓
Booking
    ↓
Payment
    ↓
Driver Matching
    ↓
Redis
    ↓
Notification

Successful requests should visually complete.

Failed requests should become visibly red.

Slow requests should visibly slow down.

==================================================
3. FAILURE INJECTION SYSTEM
==================================================

Allow the learner to intentionally break the system.

Failure injection controls:

- Payment failure
- Payment timeout
- Payment dependency slow
- Redis slow
- Redis unavailable
- Database slow
- Database unavailable
- Driver matching slow
- Driver matching unavailable
- Notification failure
- API Gateway failure
- Random errors
- HTTP 500
- HTTP 429
- HTTP 503
- Network latency
- Packet loss simulation
- CPU saturation
- High traffic
- Memory pressure
- Dependency degradation

Each failure must visibly affect:

- request animation
- latency
- errors
- metrics
- logs
- traces
- service map
- SLO
- error budget
- burn rate
- alerts

==================================================
4. SCENARIO PRESETS
==================================================

Create one-click scenario presets:

1. Healthy System
2. Slow Dependency
3. Payment Failure
4. Redis Failure
5. Database Slow
6. High Traffic
7. Traffic Spike
8. Silent Failure
9. Partial Region Failure
10. Bad Deployment
11. Cascading Failure
12. 3AM Production Incident

Each scenario should explain:

“What changed?”

“What should you observe?”

“What signal should you check first?”

==================================================
5. MONITORING VS OBSERVABILITY
==================================================

Create an interactive demonstration.

Show an infrastructure dashboard where:

CPU       🟢
Memory    🟢
Disk      🟢
Network   🟢

but:

Booking Success Rate 🔴

The learner should discover:

Infrastructure can look healthy while the user experience is broken.

Provide an interactive comparison:

MONITORING

Known conditions
Dashboards
Threshold alerts
Known failure modes

vs

OBSERVABILITY

Explore unknown problems
Correlate telemetry
Investigate individual requests
Understand why something happened

Include an “Explain Why” button.

==================================================
6. METRICS LAB
==================================================

Create a full Metrics page.

Show live:

- Request rate
- Error rate
- Success rate
- Latency
- CPU
- Memory
- Saturation
- Queue depth
- Active connections
- Database connections

==================================================
7. COUNTERS
==================================================

Demonstrate Counter metrics.

Examples:

http_requests_total
booking_success_total
booking_errors_total
payments_total

Show:

current value
rate/sec
increase over time

Explain:

Counters generally increase and are commonly used to derive rates.

==================================================
8. GAUGES
==================================================

Demonstrate Gauge metrics.

Examples:

CPU utilization
memory usage
queue depth
active connections
temperature

Show values increasing/decreasing live.

Explain:

Gauge represents a current value and can move in both directions.

==================================================
9. HISTOGRAMS
==================================================

Create interactive latency histogram.

Show:

p50
p90
p95
p99

Allow the learner to inject latency and see the distribution change.

Example:

p50 = 120 ms
p95 = 480 ms
p99 = 2.8 sec

Explain why averages can hide tail latency.

Add:

“Average vs Percentile” interactive comparison.

==================================================
10. RED METHOD
==================================================

Create RED dashboard.

R = Rate
E = Errors
D = Duration

Show all three changing live as the learner changes traffic/failures.

Include explanation and challenge:

“Which RED signal changed first?”

==================================================
11. USE METHOD
==================================================

Create USE dashboard.

U = Utilization
S = Saturation
E = Errors

Apply it to:

CPU
Memory
Disk
Network

Show utilization and saturation visually.

==================================================
12. FOUR GOLDEN SIGNALS
==================================================

Create interactive Four Golden Signals panel:

Latency
Traffic
Errors
Saturation

Show live charts.

Explain when each signal matters.

==================================================
13. STRUCTURED LOGGING
==================================================

Create a realistic Logs Explorer.

Example:

{
  "timestamp": "...",
  "level": "ERROR",
  "service": "payment",
  "booking_id": "BK123",
  "trace_id": "abc123",
  "span_id": "def456",
  "region": "Pune",
  "payment_method": "UPI",
  "status": 504,
  "message": "Payment authorization timeout"
}

Allow:

- search
- filtering
- service filter
- severity filter
- trace_id filter
- booking_id filter
- region filter
- payment method filter
- timestamp filter

Clicking a log must open:

“View Trace”

and navigate to the corresponding trace.

==================================================
14. DISTRIBUTED TRACING
==================================================

Create a professional trace viewer.

Show:

Trace ID

Trace duration

Waterfall timeline

Example:

Booking API       ━━━━━━━━━ 120ms
Payment           ━━━━━━━ 90ms
Driver Matching   ━━━━━━━━━━━━━━━━━━━━━ 2.8s
Redis             ━━━━━━━━━━━━━━━━━ 2.6s

Highlight the slow/error span.

Explain:

A trace answers:

“Where exactly did this request spend its time?”

==================================================
15. SPANS
==================================================

Every trace should contain spans.

Each span should show:

- span_id
- parent_span_id
- service
- operation
- start time
- duration
- status
- attributes

Clicking a span opens details.

==================================================
16. W3C TRACE CONTEXT
==================================================

Show a realistic:

traceparent

header.

Example:

00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01

Explain:

trace-id
parent-id
flags

Animate trace context moving from:

Gateway
→ Booking
→ Payment
→ Driver Matching
→ Database

==================================================
17. CORRELATION
==================================================

This is one of the MOST IMPORTANT features.

Logs, metrics and traces must NOT feel like separate unrelated pages.

They must be connected.

Example:

Metric:
Booking errors ↑

Click metric point.

↓

Show related traces.

Click trace.

↓

Show related spans.

Click span.

↓

Show related logs.

Click log.

↓

Return to same trace.

Use shared:

trace_id

service
timestamp
request_id

Create “Jump to related telemetry” buttons everywhere.

==================================================
18. OPENTELEMETRY
==================================================

Create a visual OpenTelemetry architecture.

Show:

Application
    ↓
OpenTelemetry API
    ↓
OpenTelemetry SDK
    ↓
OpenTelemetry Collector
    ↓
OTLP
    ↓
Backend

Animate telemetry packets flowing through the pipeline.

Explain:

API
SDK
Collector
Exporter
OTLP

Allow clicking every component to learn what it does.

==================================================
19. OTEL API
==================================================

Explain:

Application instrumentation interface.

Show simulated code-like examples.

No need to execute real backend code.

==================================================
20. OTEL SDK
==================================================

Show:

Tracer
Meter
Logger
Exporter
Processor

Explain how SDK generates/processes telemetry.

==================================================
21. OTEL COLLECTOR
==================================================

Create Collector visualization.

Show:

Receivers
Processors
Exporters

Example:

Application
→ Receiver
→ Batch Processor
→ Sampling Processor
→ Exporter
→ Backend

Animate telemetry.

==================================================
22. OTLP
==================================================

Show OTLP as the transport/protocol between telemetry producers/collectors/backends.

Explain why vendor-neutral telemetry matters.

==================================================
23. HEAD SAMPLING
==================================================

Create an interactive sampling simulator.

Example:

1000 traces
1% sampling

Show:

1000 incoming
10 kept
990 discarded

Animate each decision.

Allow sampling rate slider:

0.1%
1%
5%
10%
25%
50%
100%

==================================================
24. TAIL SAMPLING
==================================================

Create comparison:

HEAD SAMPLING

Decision early.

vs

TAIL SAMPLING

Wait for trace outcome.

Demonstrate:

Successful fast trace → discard

Slow trace → keep

Error trace → keep

Rare important trace → keep

Show why tail sampling can preserve valuable failures.

==================================================
25. CARDINALITY
==================================================

Create interactive cardinality simulator.

Low cardinality:

method
status
region

High cardinality:

customer_id
booking_id
request_id

Allow user to add attributes.

Show:

Unique values
Storage impact
Query usefulness
Cost

Create visual:

VALUE ↑
COST ↑
COMPLEXITY ↑

Explain why high cardinality is powerful but expensive.

==================================================
26. SLO LAB
==================================================

Create SLO calculator.

Selectable:

99%
99.9%
99.95%
99.99%

Month length:

28
30
31 days

Calculate exact:

Allowed downtime
Error budget
Remaining budget
Budget consumed

For 99.9% in 30 days show:

43 minutes 12 seconds

Explain the math.

==================================================
27. ERROR BUDGET
==================================================

Show:

Total budget
Used budget
Remaining budget
Burn rate

Animate the error budget shrinking when failures occur.

Example:

100% budget
↓
90%
↓
70%
↓
40%
↓
10%
↓
0%

==================================================
28. BURN RATE
==================================================

Create live burn-rate simulator.

Show:

1x
2x
5x
10x
50x
100x

Create symptom-based alert states:

Healthy
Warning
Critical

Explain:

Burn rate tells us how quickly we're consuming our error budget.

==================================================
29. SYMPTOM-BASED ALERTING
==================================================

Demonstrate:

Bad alert:

CPU > 80%

vs

Better alert:

Booking SLO is burning too quickly.

Allow learner to compare the two.

==================================================
30. SERVICE MAP
==================================================

Create dynamic service topology.

Nodes:

Gateway
Booking
Payment
Driver Matching
Redis
Database
Notification

Edges should show:

Request rate
Error rate
Latency

The service map must be derived from simulated trace relationships.

When a dependency becomes slow:

the edge/node should visually change.

==================================================
31. eBPF VISUALIZATION
==================================================

Create an educational eBPF visualization.

Show:

Application
Kernel
Network
System Calls
Processes

Explain that eBPF can provide lower-level observability with less application-level instrumentation.

Show:

App instrumentation

vs

eBPF visibility

Explain they complement each other.

==================================================
32. CONTINUOUS PROFILING
==================================================

Create animated flamegraph-style CPU profiler.

Example:

Booking Service
████████████████ 40% JSON serialization
██████████       25% DB client
██████           15% encryption
████             10% GC
██               10% other

Allow simulated workload changes.

Show how CPU hotspots change.

==================================================
33. RUM
==================================================

Create Real User Monitoring dashboard.

Show users:

India
US
UK
etc.

Show frontend performance.

Core Web Vitals:

LCP
INP
CLS

Animate values changing when frontend/network conditions change.

Explain:

Backend healthy ≠ good user experience.

==================================================
34. 3 AM INCIDENT ROOM
==================================================

This should be the FINAL CAPSTONE.

Create a realistic guided incident.

Starting state:

Infrastructure dashboard:

CPU 🟢
Memory 🟢
Disk 🟢
Network 🟢

But:

Booking success 🔴
SLO burn rate 🔥

Scenario:

UPI payment dependency becomes slow.

The learner must investigate.

Do NOT immediately reveal the answer.

Create a guided investigation.

STEP 1:

Detect alert.

STEP 2:

Look at SLO.

STEP 3:

Inspect burn rate.

STEP 4:

Open metrics.

STEP 5:

Break down by:

region
payment method
service version

STEP 6:

Discover UPI problem.

STEP 7:

Open trace.

STEP 8:

Find slow payment span.

STEP 9:

Open logs using trace_id.

STEP 10:

Find timeout.

STEP 11:

Check deployment/config timeline.

STEP 12:

Identify root cause.

STEP 13:

Mitigate.

STEP 14:

Verify recovery.

STEP 15:

Write final incident summary.

Show:

Detection
Impact
Root Cause
Evidence
Mitigation
Recovery
Lessons Learned

Add hints.

Add score.

Add completion status.

==================================================
35. ALL 28 LEARNING MODULES
==================================================

Create a Learning Center containing exactly these core 28 modules:

1. Monitoring vs Observability
2. Logs
3. Structured Logging
4. Metrics
5. Counter
6. Gauge
7. Histogram / Percentiles
8. RED
9. USE
10. Four Golden Signals
11. Distributed Tracing
12. Spans
13. W3C Trace Context / traceparent
14. Telemetry Correlation / Trace ID
15. OpenTelemetry API
16. OpenTelemetry SDK
17. OpenTelemetry Collector
18. OTLP
19. Head Sampling
20. Tail Sampling
21. Cardinality
22. SLOs
23. Error Budget / Downtime Math
24. Symptom-based Alerting / Burn Rate
25. Service Maps
26. eBPF Auto-Instrumentation
27. Continuous Profiling
28. RUM / Core Web Vitals

Every module must contain:

- Beginner explanation
- Why it matters
- Real-world example
- Interactive simulation
- Controls
- Animation
- Visual explanation
- Key takeaway
- Mini challenge
- “Explain like I’m a beginner”
- “Go deeper”
- Mark as complete

==================================================
36. LEARNING PROGRESS
==================================================

Create progress tracking.

Show:

28 modules
Completed
In progress
Remaining

Example:

12 / 28 completed

Add progress bar.

Persist progress locally.

==================================================
37. MINI CHALLENGES
==================================================

Every module should have a small challenge.

Examples:

“What happens if traffic doubles?”

“Which metric is a Gauge?”

“Find the slowest span.”

“Identify the error from logs.”

“Choose RED vs USE.”

“Calculate the error budget.”

“Should this trace be sampled?”

“Find the root cause of this incident.”

Give immediate feedback.

==================================================
38. GLOSSARY
==================================================

Create searchable glossary.

Terms include:

Observability
Monitoring
Telemetry
Log
Structured Log
Metric
Counter
Gauge
Histogram
Percentile
RED
USE
Golden Signals
Trace
Span
Trace ID
Span ID
Trace Context
traceparent
OpenTelemetry
API
SDK
Collector
OTLP
Sampling
Head Sampling
Tail Sampling
Cardinality
SLO
SLI
SLA
Error Budget
Burn Rate
Service Map
eBPF
Profiling
RUM
LCP
INP
CLS

Each term should have:

simple definition
example
visual explanation
related concepts

==================================================
39. GLOBAL CONTROLS
==================================================

Top control bar:

▶ Play
⏸ Pause
⏭ Step
↻ Reset

Simulation speed:

0.5x
1x
2x
5x

Traffic:

Low
Normal
High
Spike

Failure Injection

Scenario Selector

==================================================
40. DASHBOARD NAVIGATION
==================================================

Main navigation:

Dashboard
Live Simulator
Metrics
Logs
Traces
Service Map
SLO & Error Budget
OpenTelemetry
Sampling & Cardinality
Profiling
RUM
3AM Incident
Learning Center
Glossary

==================================================
41. VISUAL DESIGN
==================================================

Use a premium dark SRE/DevOps console aesthetic.

Think:

Grafana
Datadog
Honeycomb
Linear
GitHub
Modern developer tools

But create an original design.

Use:

dark background
glass panels
subtle gradients
clear typography
animated charts
smooth transitions
service topology animations
terminal/log aesthetics
waterfall trace visualization
interactive metric charts
professional spacing

Avoid visual overload.

The learner should always understand:

WHAT is happening
WHY it is happening
WHERE it is happening
HOW to investigate it

==================================================
42. ANIMATION REQUIREMENTS
==================================================

Animations are important.

Animate:

request packets
service communication
latency
errors
trace spans
logs arriving
metric counters
histogram changes
sampling decisions
cardinality growth
error budget depletion
burn-rate spikes
service map edges
OpenTelemetry packets
profiling flamegraph
RUM metrics

Animations must communicate meaning, not just decoration.

Allow animation speed control.

==================================================
43. “EXPLAIN THIS” SYSTEM
==================================================

Every important UI component should have:

“Explain this”

button.

When clicked show:

What is it?
Why does it matter?
What am I seeing?
What should I look for?
Real-world example.

Use beginner-friendly language.

Allow:

Simple Mode
Deep Dive Mode

==================================================
44. SEARCH
==================================================

Global search should search:

modules
concepts
logs
services
trace IDs
metrics
glossary

For example:

Search:

trace_id=abc123

should find related logs and traces.

==================================================
45. CROSS-SIGNAL INVESTIGATION
==================================================

Create an explicit “Investigation Mode”.

Example:

Metric spike
↓
Find affected service
↓
Open traces
↓
Find slow span
↓
Open logs
↓
Find error
↓
Check deployment
↓
Root cause

This should visually teach the learner how real SRE investigations work.

==================================================
46. INCIDENT TIMELINE
==================================================

Create an incident timeline:

03:00
Alert triggered

03:02
SLO burn detected

03:04
Metrics investigated

03:07
Affected region discovered

03:10
Trace found

03:12
Slow span identified

03:15
Logs correlated

03:18
Root cause identified

03:22
Mitigation applied

03:27
Recovery confirmed

==================================================
47. BUSINESS VS INFRASTRUCTURE HEALTH
==================================================

Explicitly demonstrate:

Infrastructure Health

vs

Application Health

vs

User Experience

vs

Business Outcome

Example:

CPU = healthy
Memory = healthy
Network = healthy

BUT

Bookings = failing.

This is a major observability lesson.

==================================================
48. MONOLITH → MICROSERVICES EVOLUTION
==================================================

Add a small interactive evolution module.

Show:

Version 1:

Monolith

then:

Version 2:

Gateway
Booking
Payment

then:

Version 3:

Five+ microservices.

Show why distributed tracing becomes more important as systems become distributed.

==================================================
49. TRACE CONTEXT ACROSS NETWORK HOPS
==================================================

Animate:

Service A

trace_id = ABC

↓

HTTP request

traceparent

↓

Service B

same trace_id

↓

Service C

same trace_id

Explain propagation.

==================================================
50. DATA CORRELATION MODEL
==================================================

Make this a major visual lesson:

METRIC
   ↓
Trace ID / Service / Time
   ↓
TRACE
   ↓
Span
   ↓
LOG
   ↓
Root Cause

Show visually that observability power comes from correlation.

==================================================
51. REALISTIC SIMULATION ENGINE
==================================================

Create a central simulation state.

When controls change:

traffic
latency
errors
dependency health
region
payment method
version

automatically recalculate:

request rate
success rate
error rate
latency
p50
p95
p99
CPU
saturation
logs
traces
spans
service map
SLO
error budget
burn rate
alerts

Do NOT make pages isolated mockups.

They should all derive from the same simulation state.

==================================================
52. EDUCATIONAL MODES
==================================================

Provide:

Beginner Mode

Guided Mode

Free Explore Mode

Incident Mode

Deep Dive Mode

Beginner Mode should explain almost everything.

Free Explore lets the learner experiment.

Incident Mode tests their skills.

==================================================
53. FINAL CAPSTONE
==================================================

At the end create:

“Can You Debug Production?”

A final interactive incident.

Give the learner only the symptom.

Do not reveal the answer.

They must use:

Metrics
Logs
Traces
Service Map
SLO
Burn Rate
Telemetry correlation

to find the root cause.

Give score:

Detection
Investigation
Correct signal selection
Root cause
Mitigation

Final result:

Observability Beginner
Observability Explorer
Observability Practitioner
SRE Detective
Production Debugging Expert

==================================================
54. TECHNICAL QUALITY
==================================================

Use React + TypeScript + Tailwind + shadcn/ui or the project's default modern stack.

Use reusable components.

Centralize simulation state.

Keep components modular.

Use realistic seeded telemetry.

No fake external integrations.

No API keys.

No backend dependency required for the learning simulator unless absolutely necessary.

Persist learner progress in localStorage.

Make responsive.

Desktop should feel like a professional observability console.

Mobile should remain usable.

Ensure no major layout overflow.

Ensure animations don't block interaction.

Respect reduced-motion accessibility preferences.

==================================================
55. FINAL REQUIREMENT
==================================================

Before considering the project complete, test these exact flows:

FLOW A:

Set traffic high
→ send bookings
→ see animated traffic
→ metrics change
→ logs appear
→ traces appear

FLOW B:

Inject payment latency
→ p95/p99 increase
→ trace payment span becomes slow
→ logs show timeout
→ service map reflects problem

FLOW C:

Inject failure
→ errors increase
→ SLO decreases
→ error budget burns
→ burn rate increases
→ alert triggers

FLOW D:

Click metric
→ related trace
→ related span
→ related log
→ same trace ID

FLOW E:

Run head sampling
→ see sampled/discarded traces

FLOW F:

Run tail sampling
→ see errors/slow traces preferentially retained

FLOW G:

Increase cardinality
→ see usefulness increase
→ see cost/complexity increase

FLOW H:

Run 3AM incident
→ investigate from symptom
→ identify root cause
→ mitigate
→ verify recovery

FLOW I:

Open each of the 28 modules
→ explanation exists
→ animation exists
→ interactive control exists
→ challenge exists
→ completion works

IMPORTANT FINAL PRINCIPLE:

The learner should finish the application feeling:

“I understand observability because I actually operated a system.”

NOT:

“I read 28 documentation pages.”

Build the application around this principle.

Insummery 
🎛️ UI se RPS/traffic increase/decrease
🚦 animated requests across microservices
💥 failures inject karke effect dekhna
📊 Counter / Gauge / Histogram live
🔴 RED / USE / Four Golden Signals
🧵 Trace + spans + traceparent
🔗 Logs ↔ Metrics ↔ Traces correlation
🆔 same Trace ID everywhere
🛰️ OpenTelemetry API → SDK → Collector → OTLP
🎯 Head vs Tail Sampling animation
📈 Cardinality cost/benefit simulator
🎯 SLO calculator + exact error budget
🔥 Burn-rate simulation
🗺️ Dynamic service map
🐝 eBPF visualization
🔥 Continuous profiling / flame graph
🌐 RUM + LCP/INP/CLS
🚨 Complete 3 AM incident simulator
🧠 28 concepts → each with explanation + animation + controls + mini challenge
🔍 Glossary/search
▶️ Play / Pause / Step-by-step / Speed
🎬 Healthy → Slow dependency → Payment failure → High traffic → Silent failure scenarios
