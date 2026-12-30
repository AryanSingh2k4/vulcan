//! Opt-in English Pulse. Use the desktop's existing TLS store and dictation worker.
//! https://docs.smallest.ai/models/speech-to-text/realtime-web-socket/quickstart
use crate::{Cmd, Heard, Problem};
use std::{
    io::ErrorKind,
    net::{TcpStream, ToSocketAddrs},
    sync::mpsc::{Receiver, TryRecvError},
    time::{Duration, Instant},
};
use tungstenite::{Connector, Message, WebSocket, client::IntoClientRequest, stream::MaybeTlsStream};

type Socket = WebSocket<MaybeTlsStream<TcpStream>>;

pub(super) struct Session {
    socket: Socket,
    stable: String,
}

fn interrupted<T>(_: T) -> Problem {
    Problem::of("Smallest.ai Live interrupted. Check your connection or select Pulse Pro.")
}

impl Session {
    pub(super) fn connect(key: &str, keywords: &str) -> Result<Self, Problem> {
        let url = format!(
            "wss://api.smallest.ai/waves/v1/stt/live?model=pulse&language=en&encoding=linear16&sample_rate=16000&keywords={}",
            keywords
        );
        let mut request = url.into_client_request().map_err(interrupted)?;
        let mut auth = tungstenite::http::HeaderValue::from_str(&format!("Bearer {key}")).map_err(interrupted)?;
        auth.set_sensitive(true);
        request.headers_mut().insert("Authorization", auth);
        let root = net_trust::rustls_client_config().ok_or_else(|| interrupted(()))?;
        let tcp = ("api.smallest.ai", 443)
            .to_socket_addrs().map_err(interrupted)?
            .take(4)
            .find_map(|addr| TcpStream::connect_timeout(&addr, Duration::from_secs(3)).ok())
            .ok_or_else(|| interrupted(()))?;
        tcp.set_write_timeout(Some(Duration::from_secs(4))).map_err(interrupted)?;
        tcp.set_read_timeout(Some(Duration::from_secs(6))).map_err(interrupted)?;
        let stream = tcp.try_clone().map_err(interrupted)?;
        let config = tungstenite::protocol::WebSocketConfig::default()
            .max_message_size(Some(262144)).max_frame_size(Some(262144));
        let (socket, _) = tungstenite::client_tls_with_config(request, stream, Some(config), Some(Connector::Rustls(root)))
            .map_err(|_| Problem::of("Could not start Smallest.ai Live. Check your key and streaming access."))?;
        // The cloned handles share socket options. Short reads keep Stop and Cancel responsive.
        tcp.set_read_timeout(Some(Duration::from_millis(18))).map_err(interrupted)?;
        Ok(Self { socket, stable: String::new() })
    }

    pub(super) fn push(&mut self, pcm: &[u8], heard: &mut dyn FnMut(Heard)) -> Result<(), Problem> {
        if !pcm.is_empty() {
            self.socket.send(Message::binary(pcm.to_vec())).map_err(interrupted)?;
        }
        if self.drain(heard)? {
            return Err(interrupted(()));
        }
        Ok(())
    }

    fn drain(&mut self, heard: &mut dyn FnMut(Heard)) -> Result<bool, Problem> {
        for _ in 0..12 {
            let message = match self.socket.read() {
                Ok(Message::Text(msg)) => msg,
                Ok(Message::Close(_)) => return Err(interrupted(())),
                Ok(_) => continue,
                Err(tungstenite::Error::Io(e)) if matches!(e.kind(), ErrorKind::WouldBlock | ErrorKind::TimedOut) => break,
                Err(e) => return Err(interrupted(e)),
            };
            let data: serde_json::Value = serde_json::from_str(&message).map_err(interrupted)?;
            if data["type"] == "error" || !data["error_code"].is_null() {
                return Err(Problem::of("Live transcription failed. Check Smallest.ai access and credits."));
            }
            let last = data["is_last"] == true;
            let words = data["transcript"].as_str().unwrap_or_default().trim();
            if !words.is_empty() {
                let mut segment = String::new();
                if !self.stable.is_empty() && !words.starts_with(['.', ',', '!', '?', ':', ';']) {
                    segment.push(' ');
                }
                segment.push_str(words);
                if self.stable.len() + segment.len() > 262144 {
                    return Err(interrupted(()));
                }
                if data["is_final"] == true || last {
                    self.stable.push_str(&segment);
                    segment.clear();
                }
                heard(Heard::Partial { stable: self.stable.clone(), tentative: segment });
            }
            if last {
                return Ok(true);
            }
        }
        Ok(false)
    }

    pub(super) fn finish(mut self, commands: &Receiver<Cmd>, heard: &mut dyn FnMut(Heard)) -> Option<Result<String, Problem>> {
        if self.socket.send(Message::text(r#"{"type":"close_stream"}"#)).is_err() {
            return Some(Err(interrupted(())));
        }
        let deadline = Instant::now() + Duration::from_secs(12);
        while Instant::now() < deadline {
            if matches!(commands.try_recv(), Ok(Cmd::Cancel) | Err(TryRecvError::Disconnected)) {
                return None;
            }
            match self.drain(heard) {
                Ok(true) if self.stable.is_empty() => return Some(Err(Problem::of(super::SILENCE))),
                Ok(true) => return Some(Ok(self.stable)),
                Ok(false) => {}
                Err(e) => return Some(Err(e)),
            }
        }
        Some(Err(interrupted(())))
    }
}
