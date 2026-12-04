// Owner: Maryam. Demo reports for the admin page (src/pages/admin/AdminReports.jsx)
import { Report } from "../models/index.js";

export async function seedReports({ create, users, products, reviews }) {
  return create(Report, [
    { reporter: users.sara._id, targetType: "Product", targetId: products.board._id, targetUser: users.khalid._id, reason: "Price looks misleading" },
    { reporter: users.fatima._id, targetType: "Review", targetId: reviews[0]._id, targetUser: users.sara._id, reason: "Offensive language in a review reply" },
    { reporter: users.sara._id, targetType: "Profile", targetId: users.huda._id, targetUser: users.huda._id, reason: "Profile photo is not her own work" },
  ]);
}
