# Third-party source references

## Call turn state

`CallTurnState.java` adapts the listening/processing/speaking state transitions from
`VoiceStateMachine.kt` in [AI Assistant for Android](https://github.com/souravanand001/ai-assistant-android),
revision `c019eca52ffb94854bb8e7c04dfbaf7e01923552`,
`app/src/main/java/com/app/assistant/speech/VoiceStateMachine.kt`.
IF adds reply revisions, immutable interrupted snapshots, completed playback
boundaries, and a terminal closed state. The upstream UI, model runtime and
speech dependencies are not copied by this adaptation.

MIT License

Copyright (c) 2025 Sourav Anand

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
