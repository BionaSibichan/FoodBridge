import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Alert, Box, Button, MenuItem, Paper, TextField, Typography } from "@mui/material";
import api, { errText } from "../api";
import { useAuth } from "../AuthContext";

const Card = ({ title, children }) => (
  <Paper sx={{ maxWidth: 440, mx: "auto", mt: 4, p: 4 }}>
    <Typography variant="h5" mb={2}>{title}</Typography>
    <Box display="flex" flexDirection="column" gap={2}>{children}</Box>
  </Paper>
);

export function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ username: "", password: "" });
  const [err, setErr] = useState("");
  const submit = async () => {
    try { await login(f.username, f.password); nav("/"); } catch (e) { setErr(errText(e)); }
  };
  return (
    <Card title="Sign in">
      {err && <Alert severity="error">{err}</Alert>}
      <TextField label="Username" onChange={(e) => setF({ ...f, username: e.target.value })} />
      <TextField label="Password" type="password" onChange={(e) => setF({ ...f, password: e.target.value })} />
      <Button variant="contained" onClick={submit}>Login</Button>
      <Typography variant="body2">No account? <Link to="/register">Register</Link></Typography>
    </Card>
  );
}

export function Register() {
  const nav = useNavigate();
  const [f, setF] = useState({ username: "", email: "", password: "", phone: "", role: "DONOR", name: "", organization_type: "", address: "" });
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const needsOrg = f.role === "DONOR" || f.role === "NGO";
  const submit = async () => {
    const { name, organization_type, address, ...base } = f;
    try {
      await api.post("/auth/register/", needsOrg ? { ...base, organization: { name, organization_type, address } } : base);
      nav("/login");
    } catch (e) { setErr(errText(e)); }
  };
  return (
    <Card title="Create account">
      {err && <Alert severity="error">{err}</Alert>}
      <TextField select label="I am a..." value={f.role} onChange={set("role")}>
        <MenuItem value="DONOR">Food donor (restaurant, bakery, store)</MenuItem>
        <MenuItem value="NGO">NGO / receiver</MenuItem>
        <MenuItem value="VOLUNTEER">Volunteer</MenuItem>
      </TextField>
      <TextField label="Username" onChange={set("username")} />
      <TextField label="Email" onChange={set("email")} />
      <TextField label="Phone" onChange={set("phone")} />
      <TextField label="Password (min 8 chars)" type="password" onChange={set("password")} />
      {needsOrg && (<>
        <TextField label="Organization name" onChange={set("name")} />
        <TextField label="Organization type (e.g. Bakery)" onChange={set("organization_type")} />
        <TextField label="Address" multiline onChange={set("address")} />
        <Alert severity="info">An admin must verify your organization before you can post or request food.</Alert>
      </>)}
      <Button variant="contained" onClick={submit}>Register</Button>
    </Card>
  );
}
