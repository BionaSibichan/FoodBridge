
import { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  TextField,
  MenuItem,
  CircularProgress,
} from "@mui/material";
import api from "../api";

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await api.get("/auth/admin/users/");
      setUsers(res.data);
    } catch (error) {
      console.error("Failed to fetch users:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.username.toLowerCase().includes(search.toLowerCase()) ||
      user.email.toLowerCase().includes(search.toLowerCase());

    const matchesRole =
      roleFilter === "ALL" || user.role === roleFilter;

    return matchesSearch && matchesRole;
  });

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 5 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" fontWeight="bold" mb={1}>
        User Management
      </Typography>

      <Typography color="text.secondary" mb={3}>
        Manage all registered users in FoodBridge.
      </Typography>

      {/* User Statistics */}
      <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap", mb: 3 }}>
        {[
          { label: "Total Users", value: users.length },
          { label: "Donors", value: users.filter(u => u.role === "DONOR").length },
          { label: "NGOs", value: users.filter(u => u.role === "NGO").length },
          { label: "Volunteers", value: users.filter(u => u.role === "VOLUNTEER").length },
        ].map((item) => (
          <Paper key={item.label} sx={{ p: 2, minWidth: 140, flex: 1 }}>
            <Typography color="text.secondary" variant="body2">
              {item.label}
            </Typography>
            <Typography variant="h4" fontWeight="bold">
              {item.value}
            </Typography>
          </Paper>
        ))}
      </Box>

      {/* Search and Filter */}
      <Box sx={{ display: "flex", gap: 2, mb: 3, flexWrap: "wrap" }}>
        <TextField
          label="Search username or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          size="small"
          sx={{ flex: 1, minWidth: 220 }}
        />

        <TextField
          select
          label="Filter by Role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          size="small"
          sx={{ width: 180 }}
        >
          <MenuItem value="ALL">All Roles</MenuItem>
          <MenuItem value="DONOR">Donors</MenuItem>
          <MenuItem value="NGO">NGOs</MenuItem>
          <MenuItem value="VOLUNTEER">Volunteers</MenuItem>
          <MenuItem value="ADMIN">Admins</MenuItem>
        </TextField>
      </Box>

      {/* Users Table */}
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell><strong>ID</strong></TableCell>
              <TableCell><strong>Username</strong></TableCell>
              <TableCell><strong>Email</strong></TableCell>
              <TableCell><strong>Role</strong></TableCell>
              <TableCell><strong>Organization</strong></TableCell>
              <TableCell><strong>Verification</strong></TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {filteredUsers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center">
                  No users found.
                </TableCell>
              </TableRow>
            ) : (
              filteredUsers.map((user) => (
                <TableRow key={user.id} hover>
                  <TableCell>{user.id}</TableCell>
                  <TableCell>{user.username}</TableCell>
                  <TableCell>{user.email}</TableCell>

                  <TableCell>
                    <Chip
                      label={user.role}
                      size="small"
                      color={
                        user.role === "ADMIN"
                          ? "error"
                          : user.role === "NGO"
                          ? "success"
                          : user.role === "DONOR"
                          ? "warning"
                          : "default"
                      }
                    />
                  </TableCell>

                  <TableCell>
                    {user.organization?.name || "—"}
                  </TableCell>

                  <TableCell>
                    {user.organization?.verification_status ? (
                      <Chip
                        label={user.organization.verification_status}
                        size="small"
                        color={
                          user.organization.verification_status === "VERIFIED"
                            ? "success"
                            : user.organization.verification_status === "REJECTED"
                            ? "error"
                            : "warning"
                        }
                      />
                    ) : (
                      "—"
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Typography color="text.secondary" mt={2}>
        Showing {filteredUsers.length} of {users.length} users
      </Typography>
    </Box>
  );
}
