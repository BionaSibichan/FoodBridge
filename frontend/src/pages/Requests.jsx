
import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Chip,
  Paper,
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

export default function Requests() {
  const { user } = useAuth();

  const [rows, setRows] = useState([]);
  const [pickups, setPickups] = useState([]);
  const [msg, setMsg] = useState(null);
  const [when, setWhen] = useState({});

  const load = async () => {
    try {
      const requestsResponse = await api.get("/requests/");
      setRows(requestsResponse.data);

      const pickupsResponse = await api.get("/pickups/");
      setPickups(pickupsResponse.data);
    } catch (e) {
      setMsg({ severity: "error", text: errText(e) });
    }
  };

  useEffect(() => {
    load();
  }, []);

  const act = async (id, action) => {
    try {
      await api.post(`/requests/${id}/${action}/`);
      setMsg(null);
      await load();
    } catch (e) {
      setMsg({ severity: "error", text: errText(e) });
    }
  };

  const schedule = async (r) => {
    try {
      const { data } = await api.post("/pickups/", {
        request_id: r.id,
        scheduled_at: new Date(when[r.id]).toISOString(),
      });

      setMsg({
        severity: "success",
        text: `Pickup scheduled successfully! Pickup code: ${data.pickup_code}`,
      });

      await load();
    } catch (e) {
      setMsg({ severity: "error", text: errText(e) });
    }
  };

  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(String(code));
      setMsg({
        severity: "success",
        text: "Pickup code copied successfully!",
      });
    } catch {
      setMsg({
        severity: "error",
        text: "Unable to copy the code.",
      });
    }
  };

  const getPickup = (requestId) => {
    return pickups.find((p) => Number(p.request) === Number(requestId));
  };

  return (
    <>
      <Typography variant="h4" mb={2}>
        Donation requests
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
              <TableCell>NGO</TableCell>
              <TableCell>Qty</TableCell>
              <TableCell>Status</TableCell>
              {user?.role === "NGO" && <TableCell>Pickup Code</TableCell>}
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {rows.map((r) => {
              const pickup = getPickup(r.id);

              return (
                <TableRow key={r.id}>
                  <TableCell>{r.food_name}</TableCell>

                  <TableCell>{r.ngo_name}</TableCell>

                  <TableCell>{r.requested_quantity}</TableCell>

                  <TableCell>
                    <Chip size="small" label={r.status} />
                  </TableCell>

                  {user?.role === "NGO" && (
                    <TableCell>
                      {pickup?.pickup_code ? (
                        <>
                          <Chip
                            label={pickup.pickup_code}
                            color="success"
                            variant="outlined"
                            sx={{
                              fontWeight: "bold",
                              fontSize: "1rem",
                              letterSpacing: 2,
                              mb: 1,
                            }}
                          />

                          <Button
                            size="small"
                            onClick={() => copyCode(pickup.pickup_code)}
                          >
                            Copy code
                          </Button>
                        </>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                  )}

                  <TableCell>
                    {user?.role === "DONOR" && r.status === "PENDING" && (
                      <>
                        <Button
                          size="small"
                          variant="contained"
                          onClick={() => act(r.id, "approve")}
                        >
                          Approve
                        </Button>{" "}
                        <Button
                          size="small"
                          color="error"
                          onClick={() => act(r.id, "reject")}
                        >
                          Reject
                        </Button>
                      </>
                    )}

                    {user?.role === "NGO" &&
                      ["PENDING", "APPROVED"].includes(r.status) &&
                      !r.pickup_id && (
                        <Button
                          size="small"
                          color="error"
                          onClick={() => act(r.id, "cancel")}
                        >
                          Cancel
                        </Button>
                      )}

                    {user?.role === "NGO" &&
                      r.status === "APPROVED" &&
                      !r.pickup_id && (
                        <>
                          <TextField
                            size="small"
                            type="datetime-local"
                            sx={{ mt: 1 }}
                            onChange={(e) =>
                              setWhen({
                                ...when,
                                [r.id]: e.target.value,
                              })
                            }
                          />

                          <Button
                            size="small"
                            variant="contained"
                            sx={{ mt: 1 }}
                            disabled={!when[r.id]}
                            onClick={() => schedule(r)}
                          >
                            Schedule pickup
                          </Button>
                        </>
                      )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Paper>
    </>
  );
}
