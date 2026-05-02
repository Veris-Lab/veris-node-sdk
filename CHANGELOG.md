# Changelog

All notable changes to this package are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).
Versioning follows [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-03-26

### Added
- `VerisCompare` client with `compareFiles`, `compareBase64`, and `compareBuffers` methods
- `getQuota()` method for checking remaining monthly Compare calls
- `VerisError` class with typed error codes for all API error states
- Automatic retry with exponential backoff on `RATE_LIMITED`
- Full TypeScript type definitions
- Express.js integration example
- Standalone face comparison examples (script mode + HTTP server)
- MIT license
