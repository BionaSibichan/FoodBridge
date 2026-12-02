import { Link, Navigate, Route, Routes } from "react-router-dom";
import { AppBar, Box, Button, Container, Toolbar, Typography } from "@mui/material";
import { useAuth } from "./AuthContext";
import { Login, Register } from "./pages/Auth";
import { HeartHandshake } from "lucide-react";
import Dashboard from "./pages/Dashboard";
import { CreateDonation, Donations } from "./pages/Donations";
import Requests from "./pages/Requests";
import Pickups from "./pages/Pickups";
import Verifications from "./pages/Verifications";
import AdminUsers from "./pages/AdminUsers";
function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function Navbar() {
  const { user, logout } = useAuth();
  const show = (...roles) => user && roles.includes(user.role);

  return (
    <AppBar
      position="static"
      sx={{
        backgroundColor: "#174C36",
        boxShadow: "0 3px 12px rgba(0,0,0,0.12)"
      }}
    >
      <Toolbar sx={{ gap: 2, px: 3 }}>

        {/* FoodBridge Logo */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            flexGrow: 1
          }}
        >
          <HeartHandshake
            size={34}
            color="#F4D99A"
            strokeWidth={2}
          />

          <Typography
            sx={{
              fontFamily: "'DM Sans', sans-serif",
              fontSize: "26px",
              fontWeight: 800,
              letterSpacing: "-1px",
              color: "#FFFFFF"
            }}
          >
            FoodBridge
          </Typography>
        </Box>

        {user ? (
          <>
            <Button color="inherit" component={Link} to="/">Dashboard</Button>
            {show("ADMIN") && (
  <>
    <Button color="inherit" component={Link} to="/verifications">
      User Verification
    </Button>

    <Button color="inherit" component={Link} to="/users">
      User Management
    </Button>
  </>
)}

            <Button color="inherit" component={Link} to="/donations">
              {show("DONOR") ? "My donations" : "Donations"}
            </Button>

            {show("DONOR") && (
              <Button color="inherit" component={Link} to="/donations/new">
                New donation
              </Button>
            )}

            {show("DONOR", "NGO", "ADMIN") && (
              <Button color="inherit" component={Link} to="/requests">
                Requests
              </Button>
            )}

            <Button color="inherit" component={Link} to="/pickups">
              Pickups
            </Button>

            <Button color="inherit" onClick={logout}>
              Logout ({user.username})
            </Button>
          </>
        ) : (
          <>
            <Button color="inherit" component={Link} to="/login">
              Login
            </Button>

            <Button color="inherit" component={Link} to="/register">
              Register
            </Button>
          </>
        )}

      </Toolbar>
    </AppBar>
  );
}
export default function App() {
  return (
    <Box>
      <Navbar />
      <Container sx={{ py: 3 }}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/verifications" element={<ProtectedRoute roles={["ADMIN"]}><Verifications /></ProtectedRoute>}/>
          <Route path="/users" element={<ProtectedRoute roles={["ADMIN"]}><AdminUsers /></ProtectedRoute>} />
          <Route path="/donations" element={<ProtectedRoute><Donations /></ProtectedRoute>} />
          <Route path="/donations/new" element={<ProtectedRoute roles={["DONOR"]}><CreateDonation /></ProtectedRoute>} />
          <Route path="/requests" element={<ProtectedRoute roles={["DONOR", "NGO", "ADMIN"]}><Requests /></ProtectedRoute>} />
          <Route path="/pickups" element={<ProtectedRoute><Pickups /></ProtectedRoute>} />
          
        </Routes>
      </Container>
    </Box>
  );
}
