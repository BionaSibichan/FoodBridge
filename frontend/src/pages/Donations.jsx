
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CardMedia,
  Chip,
  Grid,
  MenuItem,
  Paper,
  TextField,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from "@mui/material";
import api, { errText } from "../api";
import { useAuth } from "../AuthContext";

const fmt = (d) => d ? new Date(d).toLocaleString() : "N/A";

const API_ROOT = (
  import.meta.env.VITE_API_URL || "http://localhost:8000/api"
).replace("/api", "");

export function Donations() {
  const { user } = useAuth();
  const isDonor = user?.role === "DONOR";

  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const [qty, setQty] = useState({});
  const [msg, setMsg] = useState(null);

  // Edit donation states
  const [editOpen, setEditOpen] = useState(false);
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [categories, setCategories] = useState([]);
  const [editForm, setEditForm] = useState({});
  const [editImage, setEditImage] = useState(null);

  // Load donations
  const load = async () => {
    try {
      const response = await api.get(
        isDonor ? "/donations/my-donations/" : "/donations/",
        {
          params: { q }
        }
      );

      setItems(response.data);
    } catch (e) {
      setMsg({
        severity: "error",
        text: errText(e)
      });
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Load categories
  useEffect(() => {
    api.get("/categories/")
      .then((response) => setCategories(response.data))
      .catch((e) => {
        setMsg({
          severity: "error",
          text: errText(e)
        });
      });
  }, []);

  // Open edit dialog
  const handleEdit = (d) => {
    setSelectedDonation(d);

    setEditForm({
      food_name: d.food_name || "",
      description: d.description || "",
      category: d.category || "",
      pickup_deadline: d.pickup_deadline
        ? d.pickup_deadline.slice(0, 16)
        : "",
      best_before: d.best_before
        ? d.best_before.slice(0, 16)
        : ""
    });

    setEditImage(null);
    setEditOpen(true);
  };

  // Handle edit field changes
  const handleEditChange = (field, value) => {
    setEditForm((prev) => ({
      ...prev,
      [field]: value
    }));
  };

  // Save edited donation
  const saveEdit = async () => {
    try {
      const formData = new FormData();

      Object.entries(editForm).forEach(([key, value]) => {
        if (value !== "" && value !== null) {
          if (
            key === "pickup_deadline" ||
            key === "best_before"
          ) {
            formData.append(
              key,
              new Date(value).toISOString()
            );
          } else {
            formData.append(key, value);
          }
        }
      });

      if (editImage) {
        formData.append("image", editImage);
      }

      await api.patch(
        `/donations/${selectedDonation.id}/`,
        formData
      );

      setMsg({
        severity: "success",
        text: "Donation updated successfully!"
      });

      setEditOpen(false);
      load();
    } catch (e) {
      setMsg({
        severity: "error",
        text: errText(e)
      });
    }
  };

  // NGO request donation
  const request = async (d) => {
    const requestedQty = Number(qty[d.id]);

    // Validate quantity
    if (
      !qty[d.id] ||
      requestedQty <= 0 ||
      !Number.isInteger(requestedQty)
    ) {
      setMsg({
        severity: "error",
        text: "Please enter a valid quantity."
      });
      return;
    }

    // Check available quantity
    if (requestedQty > d.available_quantity) {
      setMsg({
        severity: "error",
        text: `Only ${d.available_quantity} portions are available.`
      });
      return;
    }

    try {
      await api.post("/requests/", {
        donation: d.id,
        requested_quantity: requestedQty
      });

      setMsg({
        severity: "success",
        text: "Request sent! Track it under Requests."
      });

      setQty((prev) => ({
        ...prev,
        [d.id]: ""
      }));
    } catch (e) {
      setMsg({
        severity: "error",
        text: errText(e)
      });
    }
  };

  // Close donation listing
  const close = async (d) => {
    try {
      await api.post(`/donations/${d.id}/close/`);

      setMsg({
        severity: "success",
        text: "Donation listing closed."
      });

      load();
    } catch (e) {
      setMsg({
        severity: "error",
        text: errText(e)
      });
    }
  };

  return (
    <>
      <Typography variant="h4" mb={2}>
        {isDonor ? "My donations" : "Available donations"}
      </Typography>

      {/* Success/Error message */}
      {msg && (
        <Alert
          severity={msg.severity}
          sx={{ mb: 2 }}
          onClose={() => setMsg(null)}
        >
          {msg.text}
        </Alert>
      )}

      {/* NGO Search */}
      {!isDonor && (
        <Box display="flex" gap={1} mb={2}>
          <TextField
            size="small"
            label="Search food"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />

          <Button variant="outlined" onClick={load}>
            Search
          </Button>
        </Box>
      )}

      {/* Donation cards */}
      <Grid container spacing={2}>
        {items.map((d) => (
          <Grid item xs={12} md={4} key={d.id}>
            <Card>
              {/* Donation image */}
              {d.image && (
                <CardMedia
                  component="img"
                  height="140"
                  image={
                    d.image.startsWith("http")
                      ? d.image
                      : API_ROOT + d.image
                  }
                  alt={d.food_name}
                />
              )}

              <CardContent>
                {/* Food name */}
                <Typography variant="h6">
                  {d.food_name}
                </Typography>

                {/* Donor name */}
                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  {d.donor_name}
                </Typography>

                {/* Donor location - NGO only */}
                {!isDonor && (
                  <Box mt={1}>
                    <Typography variant="body2">
                      📍 {d.donor_address || "Donor location unavailable"}
                    </Typography>

                    {d.donor_latitude != null &&
                      d.donor_longitude != null && (
                        <Button
                          size="small"
                          variant="outlined"
                          sx={{ mt: 1 }}
                          href={`https://www.google.com/maps?q=${d.donor_latitude},${d.donor_longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          View Donor on Map
                        </Button>
                      )}
                  </Box>
                )}

                {/* Description */}
                <Typography variant="body2" mt={1}>
                  {d.description}
                </Typography>

                {/* Quantity and status */}
                <Box
                  my={1}
                  display="flex"
                  gap={1}
                  flexWrap="wrap"
                >
                  <Chip
                    size="small"
                    color="primary"
                    label={`${d.available_quantity}/${d.total_quantity} available`}
                  />

                  <Chip
                    size="small"
                    label={d.status}
                  />
                </Box>

                {/* Pickup deadline */}
                <Typography variant="caption" display="block">
                  Pickup by: {fmt(d.pickup_deadline)}
                </Typography>

                {/* Best before */}
                <Typography variant="caption" display="block">
                  Best before: {fmt(d.best_before)}
                </Typography>

                {/* NGO request option */}
                {user?.role === "NGO" && (
                  <Box display="flex" gap={1} mt={2}>
                    <TextField
                      size="small"
                      type="number"
                      label="Qty"
                      sx={{ width: 100 }}
                      value={qty[d.id] || ""}
                      inputProps={{
                        min: 1,
                        max: d.available_quantity,
                        step: 1
                      }}
                      onChange={(e) =>
                        setQty({
                          ...qty,
                          [d.id]: e.target.value
                        })
                      }
                    />

                    <Button
                      variant="contained"
                      onClick={() => request(d)}
                    >
                      Request
                    </Button>
                  </Box>
                )}

                {/* Donor edit and close options */}
                {isDonor && d.status === "OPEN" && (
                  <Box display="flex" gap={1} mt={2}>
                    <Button
                      variant="outlined"
                      onClick={() => handleEdit(d)}
                    >
                      Edit
                    </Button>

                    <Button
                      color="error"
                      variant="outlined"
                      onClick={() => close(d)}
                    >
                      Close listing
                    </Button>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}

        {/* No donations */}
        {items.length === 0 && (
          <Grid item xs={12}>
            <Typography>
              Nothing here yet.
            </Typography>
          </Grid>
        )}
      </Grid>

      {/* Edit Donation Dialog */}
      <Dialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          Edit Donation
        </DialogTitle>

        <DialogContent>
          <Box
            display="flex"
            flexDirection="column"
            gap={2}
            mt={1}
          >
            <TextField
              label="Food name"
              fullWidth
              value={editForm.food_name || ""}
              onChange={(e) =>
                handleEditChange("food_name", e.target.value)
              }
            />

            <TextField
              label="Description / food safety notes"
              multiline
              rows={3}
              fullWidth
              value={editForm.description || ""}
              onChange={(e) =>
                handleEditChange("description", e.target.value)
              }
            />

            <TextField
              select
              label="Category"
              fullWidth
              value={editForm.category || ""}
              onChange={(e) =>
                handleEditChange("category", e.target.value)
              }
            >
              <MenuItem value="">
                None
              </MenuItem>

              {categories.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.name}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="Pickup deadline"
              type="datetime-local"
              fullWidth
              InputLabelProps={{ shrink: true }}
              value={editForm.pickup_deadline || ""}
              onChange={(e) =>
                handleEditChange("pickup_deadline", e.target.value)
              }
            />

            <TextField
              label="Best before"
              type="datetime-local"
              fullWidth
              InputLabelProps={{ shrink: true }}
              value={editForm.best_before || ""}
              onChange={(e) =>
                handleEditChange("best_before", e.target.value)
              }
            />

            {/* Image upload */}
            <Button
              component="label"
              variant="outlined"
            >
              {editImage
                ? editImage.name
                : "Change food image"}

              <input
                hidden
                type="file"
                accept="image/*"
                onChange={(e) =>
                  setEditImage(e.target.files[0])
                }
              />
            </Button>
          </Box>
        </DialogContent>

        {/* Dialog buttons */}
        <DialogActions>
          <Button onClick={() => setEditOpen(false)}>
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={saveEdit}
          >
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

export function CreateDonation() {
  const nav = useNavigate();

  const [cats, setCats] = useState([]);

  const [f, setF] = useState({
    food_name: "",
    description: "",
    total_quantity: "",
    category: "",
    pickup_deadline: "",
    best_before: ""
  });

  const [image, setImage] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    api.get("/categories/")
      .then((r) => setCats(r.data));
  }, []);

  const set = (k) => (e) =>
    setF({ ...f, [k]: e.target.value });

  const submit = async () => {
    const fd = new FormData();

    const formData = {
      ...f,
      pickup_deadline: f.pickup_deadline
        ? new Date(f.pickup_deadline).toISOString()
        : "",
      best_before: f.best_before
        ? new Date(f.best_before).toISOString()
        : ""
    };

    Object.entries(formData).forEach(([k, v]) => {
      if (v !== "" && v !== null) {
        fd.append(k, v);
      }
    });

    if (image) {
      fd.append("image", image);
    }

    try {
      await api.post("/donations/", fd);
      nav("/donations");
    } catch (e) {
      setErr(errText(e));
    }
  };

  return (
    <Paper sx={{ maxWidth: 520, mx: "auto", p: 4 }}>
      <Typography variant="h5" mb={2}>
        Post a food donation
      </Typography>

      <Box display="flex" flexDirection="column" gap={2}>
        {err && (
          <Alert severity="error">
            {err}
          </Alert>
        )}

        <TextField
          label="Food name"
          onChange={set("food_name")}
        />

        <TextField
          label="Description / food safety notes"
          multiline
          onChange={set("description")}
        />

        <TextField
          label="Quantity (portions)"
          type="number"
          onChange={set("total_quantity")}
        />

        <TextField
          select
          label="Category"
          value={f.category}
          onChange={set("category")}
        >
          <MenuItem value="">
            None
          </MenuItem>

          {cats.map((c) => (
            <MenuItem key={c.id} value={c.id}>
              {c.name}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          label="Pickup deadline"
          type="datetime-local"
          InputLabelProps={{ shrink: true }}
          onChange={set("pickup_deadline")}
        />

        <TextField
          label="Best before"
          type="datetime-local"
          InputLabelProps={{ shrink: true }}
          onChange={set("best_before")}
        />

        <Button
          variant="outlined"
          component="label"
        >
          {image ? image.name : "Upload photo"}

          <input
            hidden
            type="file"
            accept="image/*"
            onChange={(e) => setImage(e.target.files[0])}
          />
        </Button>

        <Alert severity="warning">
          Only donate food that is safe to eat. Never list expired or unsafe food.
        </Alert>

        <Button
          variant="contained"
          onClick={submit}
        >
          Publish donation
        </Button>
      </Box>
    </Paper>
  );
}
