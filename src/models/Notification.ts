import { Schema, model, Document } from 'mongoose';

export interface NotificationDocument extends Document {
  userId: string;
  type: 
    | 'post_approved'    // Admin approved user's team/player submission
    | 'post_rejected'    // Admin rejected user's team/player submission
    | 'post_submitted'   // New team/player submitted by user (admin receives)
    | 'like_received'    // Someone liked item user favorited
    | 'favorite_received' // Someone favorited item user favorited
    | 'admin_warning'   // Admin sent a warning
    | 'user_activity'   // General user activity (admin receives)
    | 'login'           // User logged in
    | 'register';       // User registered
  title: string;
  message: string;
  read: boolean;
  metadata?: {
    itemId?: string;
    itemName?: string;
    itemType?: 'team' | 'player';
    actionBy?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<NotificationDocument>(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    type: {
      type: String,
      required: true,
      enum: ['post_approved', 'post_rejected', 'post_submitted', 'like_received', 'favorite_received', 'admin_warning', 'user_activity', 'login', 'register'],
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    read: {
      type: Boolean,
      default: false,
      index: true,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    collection: 'notification',
  }
);

export const Notification = model<NotificationDocument>('Notification', notificationSchema);
export default Notification;
