
import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Chip,
  MenuItem,
  Paper,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";

import api, { errText } from "../api";
import { useAuth } from "../AuthContext";

export default function Pickups() {
  const { user } = useAuth();

  const [rows, setRows] = useState([]);
  const [vols, setVols] = useState([]);
  const [code, setCode] = useState({});
  const [msg, setMsg] = useState(null);

  const load = async () => {
    try {
      const response = await api.get("/pickups/");
      setRows(response.data);
    } catch (e) {
      setMsg({ severity: "error", text: errText(e) });
    }
  };

  useEffect(() => {
    load();

    if (user?.role === "NGO") {
      api.get("/auth/volunteers/")
        .then((r) => setVols(r.data))
        .catch((e) => setMsg({ severity: "error", text: errText(e) }));
    }
  }, []);

  const post = async (url, body) => {
    try {
      await api.post(url, body);
      setMsg(null);
      await load();
    } catch (e) {
      setMsg({ severity: "error", text: errText(e) });
    }
  };

  const copyCode = async (pickupCode) => {
    try {
      await navigator.clipboard.writeText(String(pickupCode));
      setMsg({ severity: "success", text: "Pickup code copied!" });
    } catch {
      setMsg({ severity: "error", text: "Unable to copy pickup code." });
    }
  };

  const canViewCode =
    user?.role === "NGO" || user?.role === "VOLUNTEER";

  return (
    <>
      <Typography variant="h4" mb={2}>
        Pickups
      </Typography>

      {msg && (
        <Alert severity={msg.severity} sx={{ mb: 2 }} onClose={() => setMsg(null)}>
          {msg.text}
        </Alert>
      )}

      <Paper sx={{ overflowX: "auto" }}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Food</TableCell>
              <TableCell>Qty</TableCell>
              <TableCell>When</TableCell>
              <TableCell>Volunteer</TableCell>
              <TableCell>Status</TableCell>

              {canViewCode && <TableCell>Pickup Code</TableCell>}

              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {rows.map((p) => (
              <TableRow key={p.id}>
                <TableCell>{p.food_name}</TableCell>

                <TableCell>{p.quantity}</TableCell>

                <TableCell>
                  {new Date(p.scheduled_at).toLocaleString()}
                </TableCell>

                <TableCell>
                  {user?.role === "NGO" && p.status === "SCHEDULED" ? (
                    <Select
                      size="small"
                      displayEmpty
                      value={p.volunteer || ""}
                      onChange={(e) =>
                        post(`/pickups/${p.id}/assign-volunteer/`, {
                          volunteer_id: e.target.value,
                        })
                      }
                    >
                      <MenuItem value="">Unassigned</MenuItem>

                      {vols.map((v) => (
                        <MenuItem key={v.id} value={v.id}>
                          {v.username}
                        </MenuItem>
                      ))}
                    </Select>
                  ) : (
                    p.volunteer_name || "—"
                  )}
                </TableCell>

                <TableCell>
                  <Chip size="small" label={p.status} />
                </TableCell>

                {canViewCode && (
                  <TableCell>
                    {p.pickup_code ? (
                      <>
                        <Typography
                          variant="h6"
                          sx={{
                            fontWeight: "bold",
                            letterSpacing: 3,
                            color: "success.main",
                          }}
                        >
                          {p.pickup_code}
                        </Typography>

                        <Button
                          size="small"
                          onClick={() => copyCode(p.pickup_code)}
                        >
                          Copy code
                        </Button>
                      </>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                )}

                <TableCell>
                  {user?.role === "DONOR" && p.status === "SCHEDULED" && (
                    <>
                      <TextField
                        size="small"
                        label="Pickup code"
                        sx={{ width: 120 }}
                        value={code[p.id] || ""}
                        onChange={(e) =>
                          setCode({ ...code, [p.id]: e.target.value })
                        }
                      />

                      <Button
                        size="small"
                        variant="contained"
                        sx={{ ml: 1 }}
                        onClick={() =>
                          post(`/pickups/${p.id}/verify-code/`, {
                            code: code[p.id],
                          })
                        }
                      >
                        Verify
                      </Button>
                    </>
                  )}

                  {["NGO", "VOLUNTEER"].includes(user?.role) &&
                    p.status === "COLLECTED" && (
                      <Button
                        size="small"
                        variant="contained"
                        onClick={() =>
                          post(`/pickups/${p.id}/complete/`, {})
                        }
                      >
                        Mark delivered
                      </Button>
                    )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
    </>
  );
}
