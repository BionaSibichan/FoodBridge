import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  FormControl,
  Grid,
  MenuItem,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";

import api from "../api";

export default function Verifications() {
  const [organizations, setOrganizations] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [processingId, setProcessingId] = useState(null);

  // Fetch organizations from Django
  const fetchOrganizations = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/organizations/");
      const data = response.data;

      // Support both normal lists and paginated DRF responses
      setOrganizations(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Failed to load organizations."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrganizations();
  }, []);

  // Change verification status
  const updateStatus = async (id, status) => {
    try {
      setProcessingId(id);
      setError("");

      await api.post(`/organizations/${id}/verify/`, { status });

      // Refresh the list after successful verification
      await fetchOrganizations();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Failed to update verification status."
      );
    } finally {
      setProcessingId(null);
    }
  };

  // Filter organizations
  const filteredOrganizations = organizations.filter((org) => {
    if (filter === "ALL") return true;
    return org.verification_status === filter;
  });

  // Calculate statistics
  const pendingCount = organizations.filter(
    (org) => org.verification_status === "PENDING"
  ).length;

  const verifiedCount = organizations.filter(
    (org) => org.verification_status === "VERIFIED"
  ).length;

  const rejectedCount = organizations.filter(
    (org) => org.verification_status === "REJECTED"
  ).length;

  // Status chip colors
  const getStatusColor = (status) => {
    if (status === "VERIFIED") return "success";
    if (status === "REJECTED") return "error";
    return "warning";
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} mb={1}>
        User Verification
      </Typography>

      <Typography color="text.secondary" mb={3}>
        Review and manage FoodBridge registered organizations.
      </Typography>

      {/* Statistics */}
      <Grid container spacing={2}>
        <Grid item xs={12} sm={4}>
          <Card>
            <CardContent>
              <Typography variant="h3" color="warning.main">
                {pendingCount}
              </Typography>
              <Typography>Pending Verification</Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={4}>
          <Card>
            <CardContent>
              <Typography variant="h3" color="success.main">
                {verifiedCount}
              </Typography>
              <Typography>Verified Organizations</Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={4}>
          <Card>
            <CardContent>
              <Typography variant="h3" color="error.main">
                {rejectedCount}
              </Typography>
              <Typography>Rejected Organizations</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Organization list */}
      <Card sx={{ mt: 3 }}>
        <CardContent>
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap={2}
            mb={2}
          >
            <Typography variant="h6">Registered Organizations</Typography>

            <FormControl size="small" sx={{ minWidth: 160 }}>
              <Select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <MenuItem value="ALL">All Organizations</MenuItem>
                <MenuItem value="PENDING">Pending</MenuItem>
                <MenuItem value="VERIFIED">Verified</MenuItem>
                <MenuItem value="REJECTED">Rejected</MenuItem>
              </Select>
            </FormControl>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          {loading ? (
            <Box display="flex" justifyContent="center" py={5}>
              <CircularProgress />
            </Box>
          ) : filteredOrganizations.length === 0 ? (
            <Alert severity="info">
              No organizations found for this filter.
            </Alert>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell><strong>Organization</strong></TableCell>
                    <TableCell><strong>Type</strong></TableCell>
                    <TableCell><strong>Address</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                    <TableCell><strong>Actions</strong></TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {filteredOrganizations.map((org) => (
                    <TableRow key={org.id}>
                      <TableCell>{org.name}</TableCell>

                      <TableCell>{org.organization_type}</TableCell>

                      <TableCell>{org.address}</TableCell>

                      <TableCell>
                        <Chip
                          label={org.verification_status}
                          color={getStatusColor(org.verification_status)}
                          size="small"
                        />
                      </TableCell>

                      <TableCell>
                        {org.verification_status !== "VERIFIED" && (
                          <Button
                            size="small"
                            color="success"
                            disabled={processingId === org.id}
                            onClick={() => updateStatus(org.id, "VERIFIED")}
                          >
                            Verify
                          </Button>
                        )}

                        {org.verification_status !== "REJECTED" && (
                          <Button
                            size="small"
                            color="error"
                            disabled={processingId === org.id}
                            onClick={() => {
                              if (window.confirm(`Reject ${org.name}?`)) {
                                updateStatus(org.id, "REJECTED");
                              }
                            }}
                          >
                            Reject
                          </Button>
                        )}

                        {processingId === org.id && (
                          <CircularProgress size={18} sx={{ ml: 1 }} />
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>
</Box>
  );
}