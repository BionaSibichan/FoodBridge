import { useEffect, useState } from "react";
import { Card, CardContent, Grid, Typography } from "@mui/material";
import api from "../api";
import { useAuth } from "../AuthContext";

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({});
  useEffect(() => { api.get("/stats/").then((r) => setStats(r.data)); }, []);
  const org = user.organization;
  return (
    <>
      <Typography variant="h4" mb={1}>Welcome, {org?.name || user.username}</Typography>
      <Typography color="text.secondary" mb={3}>
        Role: {user.role}{org && ` · Verification: ${org.verification_status}`}
      </Typography>
      <Grid container spacing={2}>
        {Object.entries(stats).map(([k, v]) => (
          <Grid item xs={6} md={3} key={k}>
            <Card><CardContent>
              <Typography variant="h3" color="primary">{v}</Typography>
              <Typography sx={{ textTransform: "capitalize" }}>{k.replaceAll("_", " ")}</Typography>
            </CardContent></Card>
          </Grid>
        ))}
      </Grid>
    </>
  );
}
