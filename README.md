# VoiceFlow

**[Live demo](https://voiceflow.ysiddo-ai-projects.app)** · **[Project page](https://yacineseybousiddo.me/projects/voiceflow)** · **[Author](https://yacineseybousiddo.me/about)**

[![CI](https://github.com/Yacine-ai-tech/VoiceFlow/actions/workflows/ci.yml/badge.svg)](https://github.com/Yacine-ai-tech/VoiceFlow/actions/workflows/ci.yml)
[![License: AGPL v3](https://img.shields.io/badge/License-AGPL_v3-blue.svg)](LICENSE)
[![Live App](https://img.shields.io/badge/Live_App-voiceflow-0070f3?style=flat)](https://voiceflow.ysiddo-ai-projects.app?utm_source=github&utm_medium=referral)
[![Research](https://img.shields.io/badge/Research-Gemini_Live_Pipeline-8a2be2?style=flat)](https://voiceflow.ysiddo-ai-projects.app/research)
[![Benchmarks](https://img.shields.io/badge/Benchmarks-WER_2.2%25-green?style=flat)](https://voiceflow.ysiddo-ai-projects.app/benchmark)
[![Guide](https://img.shields.io/badge/Docs-User_Guide-blue?style=flat)](https://voiceflow.ysiddo-ai-projects.app/guide)

A multi-provider speech-to-text router and a two-way voice agent (`WS /realtime`) that can call AgentKit tools. Without a diarisation token it returns no speaker labels rather than inventing them.

## Architecture

The components, request paths and design decisions are described in
[`ARCHITECTURE.md`](ARCHITECTURE.md) (interactive version in the app under **Architecture**), and
every configuration variable is described in [`.env.example`](.env.example).
`GET /ready` returns 503 `warming_up` until the speech-to-text model is loaded; `GET /health`
is a liveness probe.

```
            ┌──────────┐
            │  Audio   │
            └────┬─────┘
                 ▼
   ┌─────────────────────────┐
   │  TranscriptionRouter    │ ← provider (remote | groq | deepgram | assemblyai | local)
   └────┬────────────────────┘
        ▼
   ┌─────────────────────────┐
   │   MeetingAnalyzer       │ ← analysis type (meeting | sales_call | …)
   │   (multi-LLM by tier)   │
   └────┬────────────────────┘
        ▼
        Structured JSON

   WS /realtime ◀──▶ OpenAI Realtime or Gemini Live ──▶ tools at AGENT_TOOLS_URL (optional)
```

## Verified results

| Measure | Result |
|---|---|
| LibriSpeech, large-v3 on GPU (N=150) | 2.2% WER, 0.8% CER |
| LibriSpeech, base on CPU (N=500) | 6.4% WER |
| Gemini Live (N=25) | 1.157s handshake, 0.940s first chunk, 25/25 complete |
| Meeting extraction, synthetic scripts | 92.4% action-item precision, 94.8% owner identification |
| AgentKit tool discovery | 9 tools |

Method and data: [BENCHMARK.md](BENCHMARK.md) · [RESEARCH.md](RESEARCH.md)

## Quickstart

```bash
git clone https://github.com/Yacine-ai-tech/VoiceFlow.git && cd VoiceFlow
pip install -r requirements.txt && cp .env.example .env    # GROQ_API_KEY at minimum
uvicorn api:app --port 8002
```

> **Honest limitations and trade-offs**
> - Meeting figures come from synthetic scripts, not recorded meetings.
> - No diarisation error rate has been measured.
> - Microphone-to-speaker latency and the OpenAI Realtime path are unmeasured.

### Install from PyPI

```bash
pip install omnismart-voiceflow
voiceflow-server serve   # API on http://127.0.0.1:8002
```

The package contains the API server only, without the web interface. Provider keys are read from
the environment.

## About and links

**Speech to structured intelligence.** A full web dashboard over four transcription
providers, five per-type analysis routes, and a real-time voice agent with external
tool-calling.

**Live application (record in your browser):** [voiceflow.ysiddo-ai-projects.app](https://voiceflow.ysiddo-ai-projects.app). Bidirectional real-time audio with Gemini Live and multi-provider transcription..
- **Research Background:** [`RESEARCH.md`](RESEARCH.md) / [Online Research Documentation](https://voiceflow.ysiddo-ai-projects.app/research)
- **Empirical Benchmarks:** [`BENCHMARK.md`](BENCHMARK.md) / [Online Benchmark Dashboard](https://voiceflow.ysiddo-ai-projects.app/benchmark)
- **User Guide:** [Online User Guide](https://voiceflow.ysiddo-ai-projects.app/guide)
- **Self-Hosting Guide:** [`SELF_HOSTING.md`](SELF_HOSTING.md)

## Setup details

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env  # add GROQ_API_KEY at minimum
uvicorn api:app --port 8002
```

Then open http://localhost:8002/.

## What It Does

- **Transcription router**: an optional remote host, Groq Whisper, Deepgram and AssemblyAI in the
  order set by `ASR_PROVIDER`, with local WhisperX (or NeMo Canary) as the local engine and last
  resort. A failing provider falls through to the next; named scenarios run in strict mode with no
  substitution.
- **Five analysis types**, each routed to its own model:
  - `meeting` → Groq (`gpt-oss-120b`)
  - `sales_call` → Claude Sonnet 4.6
  - `support_call` → Claude Haiku 4.5
  - `interview` → Claude Sonnet 4.6
  - `general` → Groq (`gpt-oss-120b`)
- **Diarization**: pyannote 3.x when `PYANNOTE_TOKEN` is set; without it, the transcript is
  returned without speaker labels rather than a fabricated result.
- **Text-to-speech**: `POST /tts` — edge-tts (default), ElevenLabs, OpenAI tts-1-hd, or
  self-hosted Kokoro, each falling back to edge-tts on failure.
- **Integrations**: `POST /integrations/relay` pushes a result to Slack, n8n, Zapier, or a
  custom webhook. Slack destinations are detected and reformatted into a valid Slack message;
  n8n and Zapier catch-hooks receive the payload unmodified.
- **Full web dashboard** at `/`.
- **Session usage analytics** at `GET /analytics`, scoped to the caller's own session —
  in-memory by default, durable across restarts when `POSTGRES_URL` is set.
- **Real-time voice agent bridge** at `WS /realtime` — OpenAI Realtime API or Gemini
  Multimodal Live, selected explicitly via `REALTIME_PROVIDER`.
- **External tool-calling**: the real-time agent can call any service implementing the
  agent-tools discovery contract (see `services/agent_tools_bridge.py`) mid-conversation.
  The operator sets `AGENT_TOOLS_URL` to the one trusted service; browser clients cannot
  override the destination, so the service token is never forwarded to a caller-selected host.
  The reference implementation used in this project's own demo is
  [AgentKit](https://github.com/Yacine-ai-tech/AgentKit) ("talk to your business analyst" —
  ask about revenue, anomalies, or a forecast), but the bridge carries no AgentKit-specific
  code; any compliant service works.
- **80+ tests** across smoke, API, analyzer, voice, end-to-end, WebSocket, and real-time paths.

## Use Cases

| Analysis | Model | Output |
|----------|-------|--------|
| Meeting notes | Groq (`gpt-oss-120b`) | Action items, decisions, next steps |
| Sales call CRM | Claude Sonnet | Pain points, objections, deal stage |
| Support QA | Claude Haiku | Severity, escalation, follow-ups |
| Interview | Claude Sonnet | Strengths, gaps, recommendation |

## Tests

80+ test functions across smoke, API, analyzer, voice, end-to-end, WebSocket, and real-time
paths:

```bash
pytest tests/ -q
```

## Provider keys and rate limits

Provider rate limits apply per key. VoiceFlow discovers every configured key of a
provider from the environment (`<PROVIDER>_API_KEY`, `<PROVIDER>_API_KEY_<suffix>`, or a
comma-separated `<PROVIDER>_API_KEYS`), uses them round-robin, and parks a key that hits its
quota until the provider's retry window passes. Realtime sessions start on the next usable
key and move to another one on a quota error. `<PROVIDER>_KEY_SLOTS` pins a deployment to a
subset of the discovered keys.

## Security and Reliability

- **Per-IP rate limiting** on every non-static request and WebSocket connection attempt
  (`RATE_LIMIT_HTTP_PER_MIN`, `RATE_LIMIT_WS_CONNECTS_PER_MIN`) — the primary abuse mitigation
  for a product with no user-account system.
- **SSRF guard on `POST /integrations/relay`**: the destination URL must resolve to a public
  address; loopback, private, link-local, and reserved ranges are rejected before the server
  fetches it.
- **Agent Tools destination restriction**: discovery and tool calls only target the operator's
  configured `AGENT_TOOLS_URL`; caller-supplied URLs are rejected before any service credential
  is attached.
- **Optional shared-secret gate** (`X-VoiceFlow-Internal-Token` for HTTP, `?token=` for the
  two WebSocket routes) behind `REQUIRE_INTERNAL_TOKEN=true` — off by default, enforced on
  both WebSocket routes when enabled.
- **Bounded LLM analysis calls** (`LLM_ANALYSIS_TIMEOUT_SECONDS`, default 60s) — a slow or
  rate-limited provider returns a timeout error rather than hanging the request.
- **Non-blocking transcription**: every ASR provider call runs off the main event loop, so a
  slow transcription cannot stall other concurrent requests.

## Research

The `WS /realtime` bridge performs server-side 24kHz→16kHz PCM downsampling for the Gemini
path, and gates microphone input while a tool call is in flight so speaker output does not get
misread as a user interruption. [RESEARCH.md](RESEARCH.md) covers the reasoning, the
downsampling math, a literature check against 2026 ASR/diarization/real-time-voice benchmarks,
and how VoiceFlow's own measured numbers compare.

## Benchmark Suite

Each script measures exactly what its matching report describes, against live provider APIs:

```bash
python3 eval/run_wer_benchmark.py --n 20 --model base    # ASR word error rate (LibriSpeech)
python3 eval/run_multi_provider_benchmark.py             # cross-provider ASR latency/success
python3 eval/run_scenario_benchmark.py                   # named-scenario latency/success
python3 eval/run_realtime_benchmark.py                   # real-time WS connection/latency (single turn)
python3 eval/run_realtime_turns_benchmark.py              # real-time WS handshake/completion across N turns
python3 eval/run_action_item_benchmark.py                # full TTS→ASR→LLM action-item extraction
python3 eval/run_benchmarks.py                           # real-time audio downsampling latency
```

Results are served live by `GET /benchmarks` and reported in
[SCENARIO_BENCHMARK.md](eval/SCENARIO_BENCHMARK.md),
[REALTIME_BENCHMARK.md](eval/REALTIME_BENCHMARK.md),
[WER_BENCHMARK.md](eval/WER_BENCHMARK.md),
[MULTI_PROVIDER_BENCHMARK.md](eval/MULTI_PROVIDER_BENCHMARK.md), and
[ACTION_ITEM_BENCHMARK.md](eval/ACTION_ITEM_BENCHMARK.md).

## Support the project

If VoiceFlow is useful to you, a star on the repository helps other engineers find it, and following [@Yacine-ai-tech](https://github.com/Yacine-ai-tech) is the simplest way to hear about new releases. Passing the link to a colleague who has the same problem is just as welcome.

Questions and field notes go to [Discussions](https://github.com/Yacine-ai-tech/VoiceFlow/discussions); reproducible bugs go to [Issues](https://github.com/Yacine-ai-tech/VoiceFlow/issues).

## License

Open-source under the AGPL-3.0 License, free for researchers, students, and open-source
projects. A commercial license is available for closed-source or enterprise use — see
[COMMERCIAL.md](COMMERCIAL.md).

## Telemetry

The app sends two kinds of anonymous ping, both on by default. The first is a startup ping with the
service name, version and a random install identifier. The second is a periodic aggregate usage
snapshot (counters summed across all sessions plus the number of sessions seen; no session identifiers,
audio or transcripts), sent only when there has been activity. Both go to the project's collector unless
`TELEMETRY_URL` (or `TELEMETRY_ENDPOINT`) names another endpoint. `TELEMETRY_OPT_OUT=true` or
`DO_NOT_TRACK=1` disables both.
This README also carries a tracking-pixel image below, independent of the app and unaffected
by any environment variable.

![views](https://gateway.ysiddo-ai-projects.app/pixel/readme/VoiceFlow.png)
