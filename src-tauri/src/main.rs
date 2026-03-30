#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{command, Window, Manager};
use mdns_sd::{ServiceDaemon, ServiceEvent};
use std::time::Duration;
use std::net::TcpStream;
use std::io::Read;
use ssh2::Session;
use tauri::Emitter;

#[command]
async fn scan_mdns() -> Vec<(String, Option<String>)> {
    let mut devices = Vec::new();

    let mdns = match ServiceDaemon::new() {
        Ok(d) => d,
        Err(_) => return devices,
    };

    let service_types = ["_http._tcp.local.", "_workstation._tcp.local."];
    let mut receivers = Vec::new();

    for service_type in &service_types {
        if let Ok(r) = mdns.browse(service_type) {
            receivers.push(r);
        }
    }

    let start = std::time::Instant::now();

    while start.elapsed() < Duration::from_secs(2) {
        for receiver in &receivers {
            if let Ok(event) = receiver.recv_timeout(Duration::from_millis(200)) {
                if let ServiceEvent::ServiceResolved(info) = event {
                    let hostname = info.get_hostname().to_string();
                    for ip in info.get_addresses() {
                        if ip.is_ipv4() && hostname.contains("SimpleAudio") {
                            devices.push((ip.to_string(), Some(hostname.clone())));
                        }
                    }
                }
            }
        }
    }

    devices
}

#[command]
async fn ssh_connect_live(
    window: Window,
    ip: &str,
    username: &str,
    password: &str,
) -> Result<(), String> {

    let tcp = TcpStream::connect(format!("{}:22", ip)).map_err(|e| e.to_string())?;
    let mut sess = Session::new().map_err(|e| e.to_string())?;
    sess.set_tcp_stream(tcp);
    sess.handshake().map_err(|e| e.to_string())?;
    sess.userauth_password(username, password).map_err(|e| e.to_string())?;

    if !sess.authenticated() {
        return Err("SSH authentication failed".into());
    } else {
        window.emit("ssh_output", "Connection successful ✅").map_err(|e| e.to_string())?;
    }

    fn run_ssh_command(window: &Window, sess: &Session, command: &str) -> Result<(), String> {
        let mut channel = sess.channel_session().map_err(|e| e.to_string())?;
        channel.exec(command).map_err(|e| e.to_string())?;

        let mut buffer = [0u8; 1024];
        while let Ok(n) = channel.read(&mut buffer) {
            if n == 0 { break; }
            let chunk = String::from_utf8_lossy(&buffer[..n]).to_string();
            window.emit("ssh_output", chunk).map_err(|e| e.to_string())?;
        }

        channel.send_eof().ok();
        channel.wait_close().ok();

        Ok(())
    }

    window.emit("ssh_output", "Checking internet ").map_err(|e| e.to_string())?;
    run_ssh_command(&window, &sess, "ping -c 1 8.8.8.8")?;
    window.emit("ssh_output", "Internet reachable").map_err(|e| e.to_string())?;

    tokio::time::sleep(Duration::from_secs(2)).await;

    let mut arch_channel = sess.channel_session().map_err(|e| e.to_string())?;
    arch_channel.exec("uname -m").map_err(|e| e.to_string())?;
    let mut arch_buf = Vec::new();
    arch_channel.read_to_end(&mut arch_buf).map_err(|e| e.to_string())?;
    arch_channel.send_eof().ok();
    arch_channel.wait_close().ok();

    let arch_str = String::from_utf8_lossy(&arch_buf).to_lowercase();
    let arch_label = if arch_str.contains("armv5") {
        "Player Identified: SimpleAudio RoomPlayer I/II"
    } else if arch_str.contains("armv7") || arch_str.contains("armhf") {
        "Player Identified: SimpleAudio RoomPlayer+ ARMHF"
    } else {
        return Err("Unknown type identified, cancelling install.".into());
    };

    window.emit("ssh_output", arch_label).map_err(|e| e.to_string())?;

    window.emit("ssh_output", "EXIT").map_err(|e| e.to_string())?;

    Ok(())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![scan_mdns, ssh_connect_live])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}