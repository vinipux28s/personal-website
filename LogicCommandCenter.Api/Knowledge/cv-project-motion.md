# Motion, a local-first workspace

Oleksandr built Motion with a React and Tiptap editor, a Rust and Tauri desktop layer and SQLite for local persistence. Yjs merges concurrent edits. The desktop sync engine can connect to a Hocuspocus relay over WebSockets. The desktop application keeps local editing available while the relay is offline.

The guest workspace at https://motion.oleksandr-vinichenko.com/?guest=1 opens in a browser with sample notes. It keeps edits local to that browser and does not connect to a private account. The desktop implementation is available at https://gitlab.com/vinipux28/motion.
