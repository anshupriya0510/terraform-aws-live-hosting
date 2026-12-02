# 🚀 Gaming Website – AWS EC2 Hosting Using Terraform

## 📌 1. Project Overview

This project demonstrates how to deploy and host a browser-based **Space Defender Game** on Amazon Web Services (AWS) using **Terraform (Infrastructure as Code)**.

Terraform automates the provisioning and management of AWS infrastructure, while Amazon EC2 provides the cloud environment to host the application.

The application can be accessed through a public IP address using a web browser.

### Project Highlights
- Infrastructure provisioning using Terraform.
- AWS IAM authentication and permissions.
- EC2 instance creation and management.
- Hosting a browser-based Space Defender game.
- Retrieving deployment details using Terraform outputs.
- Accessing the application through a public IP address.

---

## 🛠️ 2. Technologies Used

| Technology | Purpose |
|---|---|
| Terraform | Infrastructure as Code (IaC) |
| AWS | Cloud infrastructure |
| Amazon EC2 | Application hosting |
| AWS IAM | Identity and access management |
| Space Defender | Browser-based game application |

---

## 🏗️ 3. AWS Architecture

The architecture consists of the following components:

1. **Developer:** Maintains Terraform configuration files and application code.
2. **Terraform:** Automates AWS infrastructure provisioning.
3. **AWS IAM:** Provides authentication and permissions to Terraform.
4. **AWS API:** Receives infrastructure requests from Terraform.
5. **Amazon EC2:** Provides the virtual server for hosting the application.
6. **Internet:** Connects users to the deployed application.
7. **Web Browser:** Allows users to access and play the game.

### Architecture Flow

Developer → Terraform → AWS IAM → AWS API → EC2 Instance → Space Defender Application → Internet → User Browser

---

## 🔄 4. Project Workflow

The project follows these steps:

**Step 1: Developer**
- Maintains Terraform configuration files and Space Defender application files.

↓

**Step 2: Terraform Initialization**
- Executes `terraform init`.
- Initializes the working directory.
- Downloads the required Terraform providers.

↓

**Step 3: AWS IAM Authentication**
- Terraform uses configured AWS credentials.
- IAM provides the necessary permissions to access AWS services.

↓

**Step 4: Terraform Validation & Planning**
- Executes `terraform fmt` to format configuration files.
- Executes `terraform validate` to validate the configuration.
- Executes `terraform plan` to preview infrastructure changes.

↓

**Step 5: Terraform Apply**
- Executes `terraform apply`.
- Applies the infrastructure configuration to AWS.

↓

**Step 6: AWS EC2 Provisioning**
- AWS creates or replaces the EC2 instance according to the Terraform configuration.

↓

**Step 7: Application Hosting**
- The Space Defender game is hosted on the EC2 instance.

↓

**Step 8: Terraform Outputs**
- Retrieves important deployment information:
  - EC2 Instance ID
  - Public IP Address
  - Website URL

↓

**Step 9: Application Access**
- Opens the website URL in a browser.
- Users can access and play the Space Defender game.

---

## ⚙️ 5. Prerequisites

Before deploying this project, ensure that you have:

1. An AWS account.
2. Terraform installed.
3. AWS CLI installed.
4. AWS credentials configured.
5. Required IAM permissions.
6. Project source code and Terraform configuration files.

Check the installations:

```bash
terraform version
aws --version
```

Configure AWS credentials:

```bash
aws configure
```

---

## 🚀 6. Deployment Steps

### Step 1: Clone the Repository

```bash
git clone <your-repository-url>
cd <your-project-folder>
```

### Step 2: Initialize Terraform

```bash
terraform init
```

### Step 3: Format Terraform Files

```bash
terraform fmt
```

### Step 4: Validate Configuration

```bash
terraform validate
```

### Step 5: Preview Infrastructure Changes

```bash
terraform plan
```

### Step 6: Deploy Infrastructure

```bash
terraform apply
```

Review the proposed changes and type `yes` when prompted.

### Step 7: Retrieve Deployment Information

```bash
terraform output
```

To retrieve individual outputs:

```bash
terraform output instance_id
terraform output public_ip
terraform output website_url
```

### Step 8: Access the Application

Copy the generated website URL and open it in your browser.

---

## 📊 7. Deployment Results

The Terraform deployment was completed successfully.

### Terraform Apply Output

```text
Apply complete! Resources: 1 added, 0 changed, 1 destroyed.
```

### Terraform Outputs

```text
instance_id = "i-05444d62f17a223f0"
public_ip   = "3.110.223.104"
website_url = "http://3.110.223.104"
```

### AWS Configuration Evidence

- IAM User: `terraform-deployment-user`
- EC2 Instance Type: `t4g.micro`
- Hosting Platform: Amazon EC2
- Application: Space Defender

**Note:** The IP address and instance ID are from the captured deployment. They may change when Terraform replaces or recreates the EC2 instance. Always use the latest Terraform outputs.

---

## 📸 8. Project Screenshots

Add your project screenshots to a folder named `screenshots` in your GitHub repository.

You can display them in this section:

### Space Defender Application

![Space Defender Game](screenshots/space-defender.png)

### Terraform Deployment

![Terraform Apply](screenshots/terraform-apply.png)

### AWS IAM User

![AWS IAM User](screenshots/iam-user.png)

### AWS EC2 Instances

![AWS EC2 Instances](screenshots/ec2-instances.png)

---

## 💻 9. Important Terraform Commands

| Command | Description |
|---|---|
| `terraform init` | Initializes Terraform |
| `terraform fmt` | Formats Terraform files |
| `terraform validate` | Validates configuration |
| `terraform plan` | Previews infrastructure changes |
| `terraform apply` | Deploys infrastructure |
| `terraform output` | Displays output values |
| `terraform show` | Displays Terraform state |
| `terraform state list` | Lists managed resources |
| `terraform destroy` | Deletes managed infrastructure |

---

## 🔐 10. Security and Cost Considerations

- Never upload AWS access keys or secret keys to GitHub.
- Use IAM permissions with the minimum access required.
- Restrict SSH access to trusted IP addresses.
- Allow only the required inbound ports.
- Keep Terraform state files secure.
- Monitor AWS resource usage and billing.
- Destroy unused infrastructure to avoid unnecessary charges.

---

## 🧹 11. Destroy Infrastructure

When the project is no longer required, execute:

```bash
terraform destroy
```

Review the proposed deletion and type `yes` to confirm.

**Warning:** This command destroys resources managed by the current Terraform state. Make sure you have backed up any important data.

---

## 🔮 12. Future Enhancements

1. Configure a custom domain name.
2. Implement HTTPS using an SSL/TLS certificate.
3. Configure remote Terraform state storage.
4. Automate deployment using CI/CD pipelines.
5. Implement monitoring and logging.
6. Improve AWS infrastructure security.
7. Add automated application deployment.

---

## 👨‍💻 13. Author

**Project:** Space Defender – AWS EC2 Hosting Using Terraform

**Author:** Anshu Priya

**GitHub:** https://github.com/anshupriya0510

---

## 🎯 14. Project Objective

The main objective of this project is to gain practical experience with Infrastructure as Code (IaC), understand AWS infrastructure provisioning, work with IAM and EC2, and deploy a browser-based application using Terraform.

**Technologies:** Terraform | AWS | EC2 | IAM | Infrastructure as Code

<img width="2055" height="2530" alt="image" src="https://github.com/user-attachments/assets/6f15ee06-b713-42c2-a9b7-3e4c9b86922d" />

<img width="1890" height="750" alt="Screenshot 2026-12-01 032138" src="https://github.com/user-attachments/assets/956ebf81-28c6-44ed-8259-51d89cc6239b" />

<img width="1142" height="462" alt="Screenshot 2026-12-01 033039" src="https://github.com/user-attachments/assets/9001ac3e-f5b4-41f7-91ce-a7d2536d1343" />

<img width="1057" height="575" alt="Screenshot 2026-12-01 032002" src="https://github.com/user-attachments/assets/c9fcc01b-8e9d-4585-8de2-096485224f33" />

<img width="1888" height="955" alt="Screenshot 2026-12-01 031928" src="https://github.com/user-attachments/assets/f366c1c6-c4e2-4aab-bd87-647a13c6b2b3" />







